class OrderItemDTO {
  constructor(item) {
    this.id = item._id;
    this.itemType = item.itemType; // 'product' or 'pack'

    if (item.itemType === "product") {
      this.product = {
        id: item.product?._id,
        title: item.productSnapshot.title,
        slug: item.product?.slug,
        image: item.productSnapshot.imageUrl || item.productSnapshot.image,
        volume: item.productSnapshot.volume, // UPDATED: Added volume
        sku: item.productSnapshot.sku,
        // UPDATED: Added honey-specific fields
        nectarSource: item.productSnapshot.nectarSource,
        color: item.productSnapshot.color,
      };
    } else if (item.itemType === "pack") {
      this.pack = {
        id: item.pack?._id,
        titre: item.packSnapshot.titre,
        slug: item.pack?.slug,
        image: item.packSnapshot.imageUrl || item.packSnapshot.image,
        label: item.packSnapshot.label,
        products: item.packSnapshot.products || [],
      };
    }

    this.quantity = item.quantity;
    this.price = item.price;
    this.salePrice = item.sale_price;
    this.subtotal = item.subtotal;
  }
}

class OrderResponseDTO {
  constructor(order) {
    this.id = order._id;
    this.orderNumber = order.orderNumber;
    this.status = order.status;
    this.isAnonymous = order.isAnonymous;

    // Customer information
    if (order.user) {
      this.customer = {
        id: order.user._id,
        email: order.user.email,
        firstName: order.user.firstName,
        lastName: order.user.lastName,
        phone: order.user.phone,
      };
    } else {
      this.customer = {
        email: order.customerEmail,
        phone: order.customerPhone,
      };
    }

    // Order items (products and packs)
    this.items = order.items.map((item) => new OrderItemDTO(item));

    // Pricing
    this.subtotal = order.subtotal;
    this.shippingCost = order.shippingCost;
    this.tax = order.tax;
    this.discount = order.discount;
    this.totalAmount = order.totalAmount;

    // Shipping
    this.shippingAddress = order.shippingAddress;

    // Payment
    this.paymentMethod = order.paymentMethod;

    // Dates
    this.orderDate = order.orderDate;
    this.cancelledAt = order.cancelledAt;

    // Notes
    this.notes = order.notes;
    this.cancellationReason = order.cancellationReason;

    // Virtuals
    this.canBeCancelled = order.canBeCancelled;
    this.isCompleted = order.isCompleted;
    this.isActive = order.isActive;
    this.totalItems = order.totalItems;

    // Item breakdown
    this.itemsBreakdown = this._getItemsBreakdown(order.items);

    // Timestamps
    this.createdAt = order.createdAt;
    this.updatedAt = order.updatedAt;
  }

  _getItemsBreakdown(items) {
    return {
      totalProducts: items.filter((i) => i.itemType === "product").length,
      totalPacks: items.filter((i) => i.itemType === "pack").length,
      totalItems: items.length,
    };
  }
}

class CreateOrderResponseDTO {
  constructor(order) {
    this.success = true;
    this.message = "Order created successfully";
    this.data = new OrderResponseDTO(order);
  }
}

class OrderSummaryDTO {
  constructor(order) {
    this.id = order._id;
    this.orderNumber = order.orderNumber;
    this.status = order.status;
    this.customerName = order.user
      ? `${order.user.firstName} ${order.user.lastName}`
      : `${order.shippingAddress.firstName} ${order.shippingAddress.lastName}`;
    this.customerEmail = order.user?.email || order.customerEmail;
    this.totalAmount = order.totalAmount;
    this.totalItems = order.items.reduce((sum, item) => sum + item.quantity, 0);
    this.orderDate = order.orderDate;
    this.isAnonymous = order.isAnonymous;

    // Item breakdown
    this.itemsBreakdown = {
      products: order.items.filter((i) => i.itemType === "product").length,
      packs: order.items.filter((i) => i.itemType === "pack").length,
    };

    // Get preview images (first 3 items)
    this.previewItems = order.items
      .slice(0, 3)
      .map((item) => {
        if (item.itemType === "product") {
          return {
            type: "product",
            image:
              item.productSnapshot?.imageUrl || item.productSnapshot?.image,
            title: item.productSnapshot?.title,
            volume: item.productSnapshot?.volume, // UPDATED: Added volume
          };
        } else if (item.itemType === "pack") {
          return {
            type: "pack",
            image: item.packSnapshot?.imageUrl || item.packSnapshot?.image,
            title: item.packSnapshot?.titre,
          };
        }
      })
      .filter(Boolean);
  }
}

class OrderListResponseDTO {
  constructor(orders, pagination) {
    this.success = true;
    this.data = orders.map((order) => new OrderSummaryDTO(order));
    this.pagination = pagination;
  }
}

class OrderStatsResponseDTO {
  constructor(stats) {
    this.success = true;
    this.stats = {
      totalOrders: stats.totalOrders || 0,
      totalSpent: stats.totalSpent || 0,
      statusCounts: stats.statusCounts || {
        pending: 0,
        confirmed: 0,
        processing: 0,
        shipped: 0,
        delivered: 0,
        cancelled: 0,
      },
      averageOrderValue:
        stats.totalOrders > 0
          ? (stats.totalSpent / stats.totalOrders).toFixed(2)
          : 0,
    };
  }
}

module.exports = {
  OrderItemDTO,
  OrderResponseDTO,
  CreateOrderResponseDTO,
  OrderSummaryDTO,
  OrderListResponseDTO,
  OrderStatsResponseDTO,
};
