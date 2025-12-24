const Order = require("../models/OrderModel");
const User = require("../models/UserModel");
const Product = require("../models/ProductModel");
const Pack = require("../models/PackModel");
const ErrorResponseDTO = require("../dto/ErrorResponseDTO");
const {
  OrderResponseDTO,
  OrderListResponseDTO,
  OrderSummaryDTO,
  OrderStatsResponseDTO,
  CreateOrderResponseDTO,
} = require("../dto/OrderDTOs");
const {
  addPresignedUrlsToProduct,
  addPresignedUrlsToPack,
} = require("../middleware/upload");

class OrderService {
  // ========== CREATE ORDER ==========
  // MAJOR UPDATE: No more variant handling

  async createOrder(createOrderDTO, userId = null) {
    // 1. Separate products and packs
    const productItems = createOrderDTO.items.filter(
      (item) => item.itemType === "product"
    );
    const packItems = createOrderDTO.items.filter(
      (item) => item.itemType === "pack"
    );

    // 2. Validate and process products (NO MORE VARIANTS)
    const orderItems = [];
    const stockUpdates = [];

    if (productItems.length > 0) {
      const productIds = productItems.map((item) => item.productId);
      const products = await Product.find({ _id: { $in: productIds } });

      // Create a Map for faster lookup
      const productsMap = new Map(products.map((p) => [p._id.toString(), p]));

      for (const itemDTO of productItems) {
        const product = productsMap.get(itemDTO.productId);

        if (!product) {
          throw new ErrorResponseDTO(
            `Product with ID ${itemDTO.productId} not found`,
            404
          );
        }

        // UPDATED: Check stock at product level (no variant)
        if (product.quantity < itemDTO.quantity) {
          throw new ErrorResponseDTO(
            `Insufficient stock for ${product.title}. Available: ${product.quantity}`,
            400
          );
        }

        // UPDATED: Use sale price if product is on sale
        const price = product.isOnSale() ? product.sale_price : product.price;
        const itemSubtotal = price * itemDTO.quantity;

        // UPDATED: Create order item without variant
        orderItems.push({
          itemType: "product",
          product: product._id,
          // ❌ REMOVED: variantId field
          productSnapshot: {
            title: product.title,
            image: product.imgs[0]?.url || "", // First product image
            volume: product.volume,
            sku: product.sku,
            // Honey-specific snapshot data
            nectarSource: product.honey_attributes?.nectar_source,
            color: product.honey_attributes?.color,
          },
          quantity: itemDTO.quantity,
          price: product.price,
          sale_price: product.sale_price,
          subtotal: itemSubtotal,
        });

        // Store stock update for later
        stockUpdates.push({
          type: "product",
          product,
          quantityToReduce: itemDTO.quantity,
        });
      }
    }

    // 3. Validate and process packs (unchanged)
    if (packItems.length > 0) {
      const packIds = packItems.map((item) => item.packId);
      const packs = await Pack.find({ _id: { $in: packIds } }).populate(
        "products.product",
        "title"
      );

      if (packs.length !== packItems.length) {
        throw new ErrorResponseDTO("One or more packs not found", 404);
      }

      for (const itemDTO of packItems) {
        const pack = packs.find((p) => p._id.toString() === itemDTO.packId);

        if (!pack) {
          throw new ErrorResponseDTO("Pack not found", 404);
        }

        if (!pack.status) {
          throw new ErrorResponseDTO(
            `Pack ${pack.titre} is not available`,
            400
          );
        }

        // Check pack stock availability
        if (pack.quantity_available < itemDTO.quantity) {
          throw new ErrorResponseDTO(
            `Insufficient stock for pack ${pack.titre}. Available: ${pack.quantity_available}`,
            400
          );
        }

        // Determine price (use sale price if available and valid)
        let packPrice = pack.pack_price;
        const now = new Date();

        if (pack.pack_sale_price) {
          const saleValid =
            (!pack.sale_starts_at || now >= pack.sale_starts_at) &&
            (!pack.sale_expired_at || now <= pack.sale_expired_at);
          if (saleValid) {
            packPrice = pack.pack_sale_price;
          }
        }

        const itemSubtotal = packPrice * itemDTO.quantity;

        // Create pack snapshot with product details
        const packProducts = pack.products.map((pp) => ({
          title: pp.product?.title || "Unknown Product",
          quantity: pp.quantity,
        }));

        orderItems.push({
          itemType: "pack",
          pack: pack._id,
          packSnapshot: {
            titre: pack.titre,
            image: pack.image_url[0]?.url || "",
            label: pack.label,
            products: packProducts,
          },
          quantity: itemDTO.quantity,
          price: pack.pack_price,
          sale_price: pack.pack_sale_price,
          subtotal: itemSubtotal,
        });

        // Store pack stock update
        stockUpdates.push({
          type: "pack",
          pack,
          quantityToReduce: itemDTO.quantity,
        });
      }
    }

    // 4. Prepare order data
    const orderData = {
      user: userId,
      isAnonymous: !userId,
      items: orderItems,
      shippingCost: createOrderDTO.shippingCost || 0,
      tax: createOrderDTO.tax || 0,
      discount: createOrderDTO.discount || 0,
      shippingAddress: createOrderDTO.shippingAddress,
      paymentMethod: createOrderDTO.paymentMethod || "cash_on_delivery",
      customerEmail: createOrderDTO.customerEmail,
      customerPhone: createOrderDTO.customerPhone,
      notes: createOrderDTO.notes,
    };

    // 5. Create order using static method
    const order = await Order.createFromCart(orderData);

    // 6. Update stock for products and packs BEFORE saving order
    // UPDATED: Product stock update at product level
    for (const update of stockUpdates) {
      if (update.type === "product") {
        // UPDATED: Direct product quantity update (no variant)
        update.product.quantity -= update.quantityToReduce;
        await update.product.save();
      } else if (update.type === "pack") {
        update.pack.quantity_available -= update.quantityToReduce;

        // Update pack stock status if needed
        if (update.pack.quantity_available === 0) {
          update.pack.stock_status = "out_of_stock";
        } else if (update.pack.quantity_available <= 5) {
          update.pack.stock_status = "limited_stock";
        }

        await update.pack.save();
      }
    }

    // 7. Save order (triggers post-save middleware for stats)
    await order.save();

    return new CreateOrderResponseDTO(order);
  }

  // ========== GET ORDERS ==========

  async getOrderById(orderId, userId = null, isAdmin = false) {
    let order;

    if (isAdmin) {
      order = await Order.findById(orderId)
        .populate("user", "email firstName lastName")
        .populate("items.product", "title slug")
        .populate("items.pack", "titre slug")
        .lean();
    } else {
      order = await Order.findOne({
        _id: orderId,
        $or: [{ user: userId }, { isAnonymous: true }],
      })
        .populate("items.product", "title slug")
        .populate("items.pack", "titre slug")
        .lean();
    }

    if (!order) {
      throw new ErrorResponseDTO("Order not found", 404);
    }

    // Add presigned URLs for images
    order = await this._addPresignedUrlsToOrder(order);

    return new OrderResponseDTO(order);
  }

  async getOrderByNumber(orderNumber, userId = null, isAdmin = false) {
    let order;

    if (isAdmin) {
      order = await Order.findOne({ orderNumber })
        .populate("user", "email firstName lastName")
        .populate("items.product", "title slug")
        .populate("items.pack", "titre slug")
        .lean();
    } else {
      order = await Order.findOne({
        orderNumber,
        $or: [{ user: userId }, { isAnonymous: true }],
      })
        .populate("items.product", "title slug")
        .populate("items.pack", "titre slug")
        .lean();
    }

    if (!order) {
      throw new ErrorResponseDTO("Order not found", 404);
    }

    // Add presigned URLs for images
    order = await this._addPresignedUrlsToOrder(order);

    return new OrderResponseDTO(order);
  }

  async getUserOrders(userId, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const orders = await Order.find({ user: userId })
      .sort({ orderDate: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await Order.countDocuments({ user: userId });

    // Add presigned URLs for all orders
    const ordersWithUrls = await Promise.all(
      orders.map((order) => this._addPresignedUrlsToOrder(order))
    );

    const pagination = {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalItems: total,
      itemsPerPage: limit,
    };

    return new OrderListResponseDTO(ordersWithUrls, pagination);
  }

  // UPDATED: Cancel order with product-level stock restoration
  async cancelOrder(orderId, userId, reason = null) {
    const order = await Order.findOne({
      _id: orderId,
      user: userId,
    });

    if (!order) {
      throw new ErrorResponseDTO("Order not found", 404);
    }

    if (!order.canBeCancelled) {
      throw new ErrorResponseDTO("Order cannot be cancelled", 400);
    }

    try {
      await order.cancel(reason);

      // Restore stock for both products and packs
      for (const item of order.items) {
        if (item.itemType === "product") {
          const product = await Product.findById(item.product);
          if (product) {
            // UPDATED: Restore product quantity directly (no variant)
            product.quantity += item.quantity;
            product.orders_count = Math.max(0, product.orders_count - 1);
            product.order_amount = Math.max(
              0,
              product.order_amount - item.subtotal
            );
            await product.save();
          }
        } else if (item.itemType === "pack") {
          const pack = await Pack.findById(item.pack);
          if (pack) {
            pack.quantity_available += item.quantity;
            pack.orders_count = Math.max(0, pack.orders_count - 1);

            // Update stock status
            if (pack.quantity_available > 5) {
              pack.stock_status = "in_stock";
            } else if (pack.quantity_available > 0) {
              pack.stock_status = "limited_stock";
            }

            await pack.save();
          }
        }
      }

      // Add presigned URLs
      const orderWithUrls = await this._addPresignedUrlsToOrder(
        order.toObject()
      );

      return new OrderResponseDTO(orderWithUrls);
    } catch (error) {
      throw new ErrorResponseDTO(error.message, 400);
    }
  }

  // ========== STATISTICS ==========

  async getUserOrderStats(userId) {
    const stats = await Order.getUserStats(userId);
    return new OrderStatsResponseDTO(stats);
  }

  async getOverallStats() {
    const stats = await Order.aggregate([
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          totalRevenue: { $sum: "$totalAmount" },
          avgOrderValue: { $avg: "$totalAmount" },
        },
      },
    ]);

    const statusStats = await Order.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    // Get item type statistics
    const itemTypeStats = await Order.aggregate([
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.itemType",
          count: { $sum: 1 },
          totalValue: { $sum: "$items.subtotal" },
        },
      },
    ]);

    return {
      success: true,
      stats: {
        totalOrders: stats[0]?.totalOrders || 0,
        totalRevenue: stats[0]?.totalRevenue || 0,
        avgOrderValue: stats[0]?.avgOrderValue || 0,
        ordersByStatus: statusStats.reduce((acc, stat) => {
          acc[stat._id] = stat.count;
          return acc;
        }, {}),
        itemTypeBreakdown: itemTypeStats.reduce((acc, stat) => {
          acc[stat._id] = {
            count: stat.count,
            totalValue: stat.totalValue,
          };
          return acc;
        }, {}),
      },
    };
  }

  // ========== SEARCH ==========

  async searchOrders(searchTerm, page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const orders = await Order.searchOrders(searchTerm, page, limit);
    const total = await Order.countDocuments({
      $or: [
        { orderNumber: { $regex: searchTerm, $options: "i" } },
        { customerEmail: { $regex: searchTerm, $options: "i" } },
        { "shippingAddress.firstName": { $regex: searchTerm, $options: "i" } },
        { "shippingAddress.lastName": { $regex: searchTerm, $options: "i" } },
      ],
    });

    // Add presigned URLs for all orders
    const ordersWithUrls = await Promise.all(
      orders.map((order) => this._addPresignedUrlsToOrder(order))
    );

    const pagination = {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalItems: total,
      itemsPerPage: limit,
    };

    return new OrderListResponseDTO(ordersWithUrls, pagination);
  }

  // ========== HELPER METHODS ==========

  /**
   * Add presigned URLs to order items (products and packs)
   */
  async _addPresignedUrlsToOrder(order) {
    const { getPresignedUrl } = require("../middleware/upload");

    // Process each item in the order
    for (let item of order.items) {
      if (item.itemType === "product" && item.productSnapshot?.image) {
        try {
          const presignedUrl = await getPresignedUrl(
            item.productSnapshot.image
          );
          item.productSnapshot.imageUrl = presignedUrl;
        } catch (error) {
          console.error("Error generating presigned URL for product:", error);
          item.productSnapshot.imageUrl = null;
        }
      } else if (item.itemType === "pack" && item.packSnapshot?.image) {
        try {
          const presignedUrl = await getPresignedUrl(item.packSnapshot.image);
          item.packSnapshot.imageUrl = presignedUrl;
        } catch (error) {
          console.error("Error generating presigned URL for pack:", error);
          item.packSnapshot.imageUrl = null;
        }
      }
    }

    return order;
  }
}

module.exports = new OrderService();
