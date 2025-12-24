const Cart = require("../models/CartModel");
const Product = require("../models/ProductModel");
const Pack = require("../models/PackModel");
const ErrorResponseDTO = require("../dto/ErrorResponseDTO");
const {
  addPresignedUrlsToProducts,
  addPresignedUrlsToPacks,
} = require("../middleware/upload");

class CartService {
  /**
   * Helper method to add presigned URLs to cart items
   */
  async _addPresignedUrlsToCart(cart) {
    if (!cart || !cart.items || cart.items.length === 0) {
      return cart;
    }

    const cartObj = cart.toObject ? cart.toObject() : cart;

    for (let i = 0; i < cartObj.items.length; i++) {
      const item = cartObj.items[i];

      if (item.item_type === "product" && item.product) {
        const productsWithUrls = await addPresignedUrlsToProducts([
          item.product,
        ]);
        cartObj.items[i].product = productsWithUrls[0];
      } else if (item.item_type === "pack" && item.pack) {
        const packsWithUrls = await addPresignedUrlsToPacks([item.pack]);
        cartObj.items[i].pack = packsWithUrls[0];
      }
    }

    return cartObj;
  }

  async _addPresignedUrlsToCartItem(item) {
    const itemObj = item.toObject ? item.toObject() : item;

    if (itemObj.item_type === "product" && itemObj.product) {
      const productsWithUrls = await addPresignedUrlsToProducts([
        itemObj.product,
      ]);
      itemObj.product = productsWithUrls[0];
    } else if (itemObj.item_type === "pack" && itemObj.pack) {
      const packsWithUrls = await addPresignedUrlsToPacks([itemObj.pack]);
      itemObj.pack = packsWithUrls[0];
    }

    return itemObj;
  }

  /**
   * Get or create cart for user/session
   */
  async getOrCreateCart(userId, sessionId) {
    if (!userId) {
      throw new ErrorResponseDTO("Session ID required for guest users", 400);
    }

    let query = {};
    if (userId && sessionId) {
      query = { $or: [{ user: userId }, { session_id: sessionId }] };
    } else if (userId) {
      query = { user: userId };
    } else {
      query = { session_id: sessionId };
    }

    let cart = await Cart.findOne(query)
      .populate({
        path: "items.product",
        select:
          "title slug subtitle volume sku quantity price sale_price sale_starts_at sale_expired_at imgs stock_status honey_attributes createdAt",
      })
      .populate({
        path: "items.pack",
        select:
          "titre slug subtitle short_description image_url pack_price pack_sale_price stock_status quantity_available sale_starts_at sale_expired_at createdAt",
        populate: {
          path: "category",
          select: "titre slug",
        },
      });

    if (!cart) {
      cart = new Cart({
        user: userId,
        session_id: sessionId,
        items: [],
      });
      await cart.save();
    }

    // Add presigned URLs before returning
    return await this._addPresignedUrlsToCart(cart);
  }

  /**
   * Add item to cart
   * UPDATED: No variant_id parameter for products
   */
  async addItem(userId, sessionId, { item_type, item_id, quantity = 1 }) {
    // Verify item exists and get pricing
    let item, price, sale_price;

    if (item_type === "product") {
      // UPDATED: No variant validation needed
      item = await Product.findById(item_id);
      if (!item || !item.status) {
        throw new ErrorResponseDTO("Product not found or unavailable", 404);
      }

      if (item.stock_status === "out_of_stock") {
        throw new ErrorResponseDTO("Product out of stock", 400);
      }

      // UPDATED: Check product stock directly (no variant)
      if (item.quantity < quantity) {
        throw new ErrorResponseDTO(
          `Insufficient stock. Only ${item.quantity} items available`,
          400
        );
      }

      price = item.price;
      sale_price = item.sale_price;
    } else if (item_type === "pack") {
      item = await Pack.findById(item_id);
      if (!item || !item.status) {
        throw new ErrorResponseDTO("Pack not found or unavailable", 404);
      }

      if (item.stock_status === "out_of_stock") {
        throw new ErrorResponseDTO("Pack out of stock", 400);
      }

      if (item.quantity_available < quantity) {
        throw new ErrorResponseDTO(
          `Insufficient stock. Only ${item.quantity_available} items available`,
          400
        );
      }

      price = item.pack_price;
      sale_price = item.pack_sale_price;
    } else {
      throw new ErrorResponseDTO("Invalid item type", 400);
    }

    // Get or create cart
    let cart = await Cart.findOne({
      $or: [{ user: userId }, { session_id: sessionId }],
    });
    if (!cart) {
      cart = new Cart({ user: userId, session_id: sessionId, items: [] });
    }

    // UPDATED: Check if item already exists (simplified - no variant)
    const existingIndex = cart.findItemIndex(item_type, item_id);

    let action = "added";
    let previousQuantity = 0;
    let addedItemIndex;

    if (existingIndex !== -1) {
      // Item exists, update quantity
      action = "updated";
      previousQuantity = cart.items[existingIndex].quantity;

      const newQuantity = previousQuantity + quantity;

      // Verify stock for the increased quantity
      if (item_type === "product" && item.quantity < newQuantity) {
        throw new ErrorResponseDTO(
          `Cannot add ${quantity} more. Only ${item.quantity} items available (you have ${previousQuantity} in cart)`,
          400
        );
      } else if (
        item_type === "pack" &&
        item.quantity_available < newQuantity
      ) {
        throw new ErrorResponseDTO(
          `Cannot add ${quantity} more. Only ${item.quantity_available} items available (you have ${previousQuantity} in cart)`,
          400
        );
      }

      cart.items[existingIndex].quantity = newQuantity;
      addedItemIndex = existingIndex;
    } else {
      // New item, add to cart
      const newItem = {
        item_type,
        quantity,
        price,
        sale_price,
      };

      if (item_type === "product") {
        newItem.product = item_id;
        // ❌ REMOVED: newItem.variant_id = variant_id;
      } else {
        newItem.pack = item_id;
      }

      cart.items.push(newItem);
      addedItemIndex = cart.items.length - 1;
    }

    cart.calculateTotals();
    await cart.save();

    // Reload cart with populated data for the specific item
    const populatedCart = await Cart.findOne({
      $or: [{ user: userId }, { session_id: sessionId }],
    })
      .populate({
        path: "items.product",
        select:
          "title slug subtitle volume sku quantity price sale_price sale_starts_at sale_expired_at imgs stock_status honey_attributes createdAt",
      })
      .populate({
        path: "items.pack",
        select:
          "titre slug subtitle image_url pack_price pack_sale_price stock_status quantity_available sale_starts_at sale_expired_at createdAt",
      });

    // Get the specific item that was added/updated
    const addedItem = populatedCart.items[addedItemIndex];

    // Add presigned URLs only to the specific item
    const itemWithUrls = await this._addPresignedUrlsToCartItem(addedItem);

    // Return minimal response
    return {
      item: itemWithUrls,
      total_items: populatedCart.items.length,
      subtotal: populatedCart.subtotal,
      discount: populatedCart.discount,
      total: populatedCart.total,
      action,
      previous_quantity: previousQuantity,
    };
  }

  /**
   * Update item quantity
   * UPDATED: Simplified stock checking (no variant)
   */
  async updateItemQuantity(userId, sessionId, itemIndex, quantity) {
    let query = {};
    if (userId && sessionId) {
      query = { $or: [{ user: userId }, { session_id: sessionId }] };
    } else if (userId) {
      query = { user: userId };
    } else {
      query = { session_id: sessionId };
    }

    const cart = await Cart.findOne(query);
    console.log("Fetched cart for update:", cart);
    if (!cart) {
      throw new ErrorResponseDTO("Cart not found", 404);
    }

    if (itemIndex < 0 || itemIndex >= cart.items.length) {
      throw new ErrorResponseDTO("Invalid item index", 400);
    }

    if (quantity < 1) {
      throw new ErrorResponseDTO("Quantity must be at least 1", 400);
    }

    const item = cart.items[itemIndex];
    const isProduct = item.item_type === "product";

    // UPDATED: Verify stock availability (no variant)
    if (isProduct) {
      const product = await Product.findById(item.product);
      if (!product || !product.status) {
        throw new ErrorResponseDTO("Product not found or unavailable", 404);
      }

      // Check product stock directly
      if (product.quantity < quantity) {
        throw new ErrorResponseDTO(
          `Insufficient stock. Only ${product.quantity} items available`,
          400
        );
      }
    } else {
      const pack = await Pack.findById(item.pack);
      if (!pack || !pack.status) {
        throw new ErrorResponseDTO("Pack not found or unavailable", 404);
      }

      if (pack.quantity_available < quantity) {
        throw new ErrorResponseDTO(
          `Insufficient stock. Only ${pack.quantity_available} items available`,
          400
        );
      }
    }

    // Update quantity and calculate totals
    cart.items[itemIndex].quantity = quantity;
    cart.calculateTotals();
    await cart.save();

    // Populate and add presigned URLs for response
    const populatedCart = await Cart.findOne(query)
      .populate({
        path: "items.product",
        select:
          "title slug subtitle volume sku quantity price sale_price sale_starts_at sale_expired_at imgs stock_status honey_attributes createdAt",
      })
      .populate({
        path: "items.pack",
        select:
          "titre slug subtitle short_description image_url pack_price pack_sale_price stock_status quantity_available sale_starts_at sale_expired_at createdAt",
        populate: {
          path: "category",
          select: "titre slug",
        },
      });

    return await this._addPresignedUrlsToCart(populatedCart);
  }

  /**
   * Remove item from cart
   * UPDATED: Simplified (no variant_id)
   */
  async removeItem(userId, sessionId, { item_type, item_id }) {
    const cart = await Cart.findOne({
      $or: [{ user: userId }, { session_id: sessionId }],
    });

    if (!cart) {
      throw new ErrorResponseDTO("Cart not found", 404);
    }

    // UPDATED: Find item without variant_id
    const itemIndex = cart.findItemIndex(item_type, item_id);

    if (itemIndex === -1) {
      throw new ErrorResponseDTO("Item not found in cart", 404);
    }

    const removedItem = cart.items[itemIndex];
    cart.items.splice(itemIndex, 1);
    cart.calculateTotals();
    await cart.save();

    const cartWithUrls = await this._addPresignedUrlsToCart(cart);

    return {
      cart: cartWithUrls,
      removed_item: {
        item_type: removedItem.item_type,
        id:
          removedItem.item_type === "product"
            ? removedItem.product
            : removedItem.pack,
        quantity: removedItem.quantity,
      },
    };
  }

  /**
   * Clear all items from cart
   */
  async clearCart(userId, sessionId) {
    let query = {};
    if (userId && sessionId) {
      query = { $or: [{ user: userId }, { session_id: sessionId }] };
    } else if (userId) {
      query = { user: userId };
    } else if (sessionId) {
      query = { session_id: sessionId };
    } else {
      throw new ErrorResponseDTO("Session ID required for guest users", 400);
    }

    let cart = await Cart.findOne(query);

    if (!cart) {
      cart = new Cart({
        user: userId,
        session_id: sessionId,
        items: [],
      });
    }

    cart.items = [];
    cart.calculateTotals();
    await cart.save();

    const populatedCart = await Cart.findOne(query)
      .populate({
        path: "items.product",
        select:
          "title slug subtitle volume sku quantity price sale_price sale_starts_at sale_expired_at imgs stock_status honey_attributes createdAt",
      })
      .populate({
        path: "items.pack",
        select:
          "titre slug subtitle short_description image_url pack_price pack_sale_price stock_status quantity_available sale_starts_at sale_expired_at createdAt",
        populate: {
          path: "category",
          select: "titre slug",
        },
      });

    return await this._addPresignedUrlsToCart(populatedCart);
  }

  /**
   * Verify cart items availability and stock
   * UPDATED: Simplified verification (no variant)
   */
  async verifyCart(userId, sessionId) {
    const cart = await Cart.findOne({
      $or: [{ user: userId }, { session_id: sessionId }],
    })
      .populate({
        path: "items.product",
        select: "title slug volume quantity stock_status",
      })
      .populate({
        path: "items.pack",
        select: "titre slug stock_status quantity_available",
      });

    if (!cart || cart.items.length === 0) {
      return {
        is_valid: true,
        items_status: [],
        warnings: [],
        errors: [],
        summary: {
          total_items: 0,
          valid_items: 0,
          invalid_items: 0,
          needs_update: false,
        },
      };
    }

    const itemsStatus = [];
    const warnings = [];
    const errors = [];
    let needsUpdate = false;
    let isValid = true;

    for (let i = 0; i < cart.items.length; i++) {
      const item = cart.items[i];
      const isProduct = item.item_type === "product";
      const itemData = isProduct ? item.product : item.pack;

      if (!itemData) {
        errors.push({
          index: i,
          item_type: item.item_type,
          message: `${isProduct ? "Product" : "Pack"} not found or removed`,
          action: "remove",
        });
        isValid = false;
        needsUpdate = true;
        continue;
      }

      const status = {
        index: i,
        item_type: item.item_type,
        id: itemData._id,
        title: isProduct ? itemData.title : itemData.titre,
        slug: itemData.slug,
        requested_quantity: item.quantity,
        available_quantity: 0,
        is_available: false,
        stock_status: itemData.stock_status,
        issues: [],
      };

      if (isProduct) {
        // UPDATED: Check product stock directly (no variant lookup)
        status.available_quantity = itemData.quantity;

        if (itemData.stock_status === "out_of_stock") {
          status.issues.push("Product out of stock");
          errors.push({
            index: i,
            item_type: "product",
            product_id: itemData._id,
            title: itemData.title,
            message: `"${itemData.title}" is out of stock`,
            action: "remove",
          });
          isValid = false;
          needsUpdate = true;
        } else if (item.quantity > itemData.quantity) {
          status.issues.push(
            `Insufficient stock (${itemData.quantity} available)`
          );
          warnings.push({
            index: i,
            item_type: "product",
            product_id: itemData._id,
            title: itemData.title,
            message: `"${itemData.title}": only ${itemData.quantity} available`,
            available_quantity: itemData.quantity,
            action: "update_quantity",
          });
          status.is_available = false;
          needsUpdate = true;
        } else if (itemData.quantity < 5) {
          status.issues.push(`Low stock (${itemData.quantity} remaining)`);
          warnings.push({
            index: i,
            item_type: "product",
            product_id: itemData._id,
            title: itemData.title,
            message: `"${itemData.title}": low stock (${itemData.quantity} remaining)`,
            action: "info",
          });
          status.is_available = true;
        } else {
          status.is_available = true;
        }
      } else {
        // Pack logic remains the same
        status.available_quantity = itemData.quantity_available || 0;

        if (itemData.stock_status === "out_of_stock") {
          status.issues.push("Pack out of stock");
          errors.push({
            index: i,
            item_type: "pack",
            pack_id: itemData._id,
            title: itemData.titre,
            message: `"${itemData.titre}" is out of stock`,
            action: "remove",
          });
          isValid = false;
          needsUpdate = true;
        } else if (item.quantity > itemData.quantity_available) {
          status.issues.push(
            `Insufficient stock (${itemData.quantity_available} available)`
          );
          warnings.push({
            index: i,
            item_type: "pack",
            pack_id: itemData._id,
            title: itemData.titre,
            message: `"${itemData.titre}": only ${itemData.quantity_available} available`,
            available_quantity: itemData.quantity_available,
            action: "update_quantity",
          });
          status.is_available = false;
          needsUpdate = true;
        } else {
          status.is_available = true;
        }
      }

      itemsStatus.push(status);
    }

    const summary = {
      total_items: cart.items.length,
      valid_items: itemsStatus.filter((s) => s.is_available).length,
      invalid_items: itemsStatus.filter((s) => !s.is_available).length,
      needs_update: needsUpdate,
    };

    const cartWithUrls = await this._addPresignedUrlsToCart(cart);

    return {
      is_valid: isValid,
      summary,
      items_status: itemsStatus,
      warnings,
      errors,
      cart_totals: {
        subtotal: cart.subtotal,
        discount: cart.discount,
        total: cart.total,
      },
      cart: cartWithUrls,
    };
  }

  /**
   * Check cart items - Get full details of items in cart
   * UPDATED: Products no longer have variants to filter
   */
  async checkCart(ids) {
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      throw new ErrorResponseDTO("IDs array is required", 400);
    }

    // Extract product and pack IDs
    const productIds = ids
      .filter((item) => item.type === "product")
      .map((item) => item.id);
    const packIds = ids
      .filter((item) => item.type === "pack")
      .map((item) => item.id);

    // UPDATED: Fetch products (no variant filtering needed)
    let products = await Product.find({
      _id: { $in: productIds },
      status: true,
    })
      .populate("subcategories", "titre slug")
      .lean();

    // Fetch packs
    const packs = await Pack.find({
      _id: { $in: packIds },
      status: true,
    })
      .populate("category", "titre slug")
      .populate({
        path: "products.product",
        select: "title slug",
      })
      .lean();

    // Fetch best sellers for recommendations
    const recommendedProducts = await Product.find({
      is_best_seller: true,
      status: true,
    })
      .select(
        "title slug subtitle volume sku quantity price sale_price sale_starts_at sale_expired_at imgs stock_status"
      )
      .limit(8)
      .lean();

    // Add presigned URLs
    const productsWithUrls = await addPresignedUrlsToProducts(products);
    const packsWithUrls = await addPresignedUrlsToPacks(packs);
    const recommendedWithUrls = await addPresignedUrlsToProducts(
      recommendedProducts
    );

    return {
      products: productsWithUrls,
      packs: packsWithUrls,
      recommended_products: recommendedWithUrls,
    };
  }

  /**
   * Merge guest cart with user cart after login/registration
   * UPDATED: Simplified merge (no variant_id handling)
   */
  async mergeGuestCart(userId, guestCartItems) {
    if (!userId) {
      throw new ErrorResponseDTO("User ID is required", 400);
    }

    if (!guestCartItems || !Array.isArray(guestCartItems)) {
      throw new ErrorResponseDTO("Guest cart items must be an array", 400);
    }

    let userCart = await Cart.findOne({ user: userId });

    const existingItemsCount = userCart ? userCart.items.length : 0;

    if (!userCart) {
      userCart = new Cart({
        user: userId,
        session_id: null,
        items: [],
      });
    }

    const mergeResults = {
      added: [],
      updated: [],
      skipped: [],
      errors: [],
    };

    // Process each guest cart item
    for (const guestItem of guestCartItems) {
      try {
        const { item_type, item_id, quantity: guestQuantity } = guestItem;

        // Validate and get item details
        let item, availableStock;

        if (item_type === "product") {
          // UPDATED: No variant_id validation
          item = await Product.findById(item_id);
          if (!item || !item.status || item.stock_status === "out_of_stock") {
            mergeResults.skipped.push({
              item_type,
              item_id,
              reason: "Product not available",
            });
            continue;
          }

          availableStock = item.quantity;
        } else if (item_type === "pack") {
          item = await Pack.findById(item_id);
          if (!item || !item.status || item.stock_status === "out_of_stock") {
            mergeResults.skipped.push({
              item_type,
              item_id,
              reason: "Pack not available",
            });
            continue;
          }

          availableStock = item.quantity_available;
        } else {
          mergeResults.errors.push({
            item_type,
            item_id,
            error: "Invalid item type",
          });
          continue;
        }

        // UPDATED: Check if item exists (simplified - no variant)
        const existingIndex = userCart.findItemIndex(item_type, item_id);

        if (existingIndex !== -1) {
          // Item exists - merge quantities using MAX logic
          const currentQuantity = userCart.items[existingIndex].quantity;
          const mergedQuantity = Math.max(currentQuantity, guestQuantity);

          if (mergedQuantity > availableStock) {
            userCart.items[existingIndex].quantity = availableStock;
            mergeResults.updated.push({
              item_type,
              item_id,
              previous_quantity: currentQuantity,
              guest_quantity: guestQuantity,
              final_quantity: availableStock,
              note: "Limited by available stock",
            });
          } else {
            userCart.items[existingIndex].quantity = mergedQuantity;
            mergeResults.updated.push({
              item_type,
              item_id,
              previous_quantity: currentQuantity,
              guest_quantity: guestQuantity,
              final_quantity: mergedQuantity,
            });
          }

          // Update pricing
          if (item_type === "product") {
            userCart.items[existingIndex].price = item.price;
            userCart.items[existingIndex].sale_price = item.sale_price;
          } else {
            userCart.items[existingIndex].price = item.pack_price;
            userCart.items[existingIndex].sale_price = item.pack_sale_price;
          }
        } else {
          // New item - add to cart
          const finalQuantity = Math.min(guestQuantity, availableStock);

          const newItem = {
            item_type,
            quantity: finalQuantity,
          };

          if (item_type === "product") {
            newItem.product = item_id;
            // ❌ REMOVED: newItem.variant_id = variant_id;
            newItem.price = item.price;
            newItem.sale_price = item.sale_price;
          } else {
            newItem.pack = item_id;
            newItem.price = item.pack_price;
            newItem.sale_price = item.pack_sale_price;
          }

          userCart.items.push(newItem);
          mergeResults.added.push({
            item_type,
            item_id,
            quantity: finalQuantity,
            note:
              finalQuantity < guestQuantity
                ? "Limited by available stock"
                : undefined,
          });
        }
      } catch (error) {
        console.error("Error processing guest item:", error);
        mergeResults.errors.push({
          item_type: guestItem.item_type,
          item_id: guestItem.item_id,
          error: error.message,
        });
      }
    }

    userCart.calculateTotals();
    await userCart.save();

    // Delete guest carts
    await Cart.deleteMany({
      user: null,
      session_id: { $exists: true, $ne: null },
    });

    // Reload with populated data
    const populatedCart = await Cart.findOne({ user: userId })
      .populate({
        path: "items.product",
        select:
          "title slug subtitle volume sku quantity price sale_price sale_starts_at sale_expired_at imgs stock_status honey_attributes createdAt",
      })
      .populate({
        path: "items.pack",
        select:
          "titre slug subtitle short_description image_url pack_price pack_sale_price stock_status quantity_available sale_starts_at sale_expired_at createdAt",
        populate: {
          path: "category",
          select: "titre slug",
        },
      });

    const cartWithUrls = await this._addPresignedUrlsToCart(populatedCart);

    return {
      cart: cartWithUrls,
      merge_summary: {
        items_added: mergeResults.added.length,
        items_updated: mergeResults.updated.length,
        items_skipped: mergeResults.skipped.length,
        errors_count: mergeResults.errors.length,
        had_existing_cart: existingItemsCount > 0,
        previous_items_count: existingItemsCount,
      },
      merge_details: mergeResults,
    };
  }
}

module.exports = new CartService();
