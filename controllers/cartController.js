const cartService = require("../services/cartService");
const {
  CartResponseDTO,
  CartVerifyResponseDTO,
  CheckCartResponseDTO,
  AddItemResponseDTO,
  RemoveItemResponseDTO,
  MergeCartResponseDTO,
} = require("../dto/CartDTOs");

/**
 * @desc    Get current cart
 * @route   GET /api/cart
 * @access  Public (optional auth)
 */
exports.getCart = async (req, res) => {
  try {
    const userId = req.user?.id;
    const sessionId = req.query.session_id;

    const cart = await cartService.getOrCreateCart(userId, sessionId);
    console.log("Cart retrieved:", cart);
    const response = new CartResponseDTO(cart);

    res.status(200).json({
      success: true,
      data: response,
    });
  } catch (error) {
    console.error("Get cart error:", error);

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    res.status(500).json({
      success: false,
      message: "Error retrieving cart",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

/**
 * @desc    Add item to cart
 * @route   POST /api/cart/items
 * @access  Protected (requires authentication)
 * UPDATED: No variant_id in request body
 */
exports.addItem = async (req, res) => {
  try {
    const userId = req.user?.id;
    const sessionId = req.body.session_id || req.query.session_id;
    const { item_type, item_id, quantity } = req.body;
    // ❌ REMOVED: variant_id from destructuring

    const result = await cartService.addItem(userId, sessionId, {
      item_type,
      item_id,
      // ❌ REMOVED: variant_id parameter
      quantity,
    });

    const response = new AddItemResponseDTO(result);

    res.status(200).json({
      success: true,
      message:
        result.action === "added"
          ? "Item added to cart successfully"
          : `Item quantity updated from ${result.previous_quantity} to ${result.item.quantity}`,
      data: response,
    });
  } catch (error) {
    console.error("Add item error:", error);

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    res.status(500).json({
      success: false,
      message: "Error adding item to cart",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

/**
 * @desc    Update item quantity
 * @route   PUT /api/cart/items/:itemIndex
 * @access  Protected (requires authentication)
 */
exports.updateQuantity = async (req, res) => {
  try {
    const userId = req.user?.id;
    const sessionId = req.query.session_id;
    const itemIndex = parseInt(req.params.itemIndex);
    const { quantity } = req.body;

    const cart = await cartService.updateItemQuantity(
      userId,
      sessionId,
      itemIndex,
      quantity
    );

    const response = new CartResponseDTO(cart);

    res.status(200).json({
      success: true,
      message: "Quantity updated successfully",
      data: response,
    });
  } catch (error) {
    console.error("Update quantity error:", error);

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    res.status(500).json({
      success: false,
      message: "Error updating quantity",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

/**
 * @desc    Remove item from cart
 * @route   DELETE /api/cart/items
 * @access  Protected (requires authentication)
 * UPDATED: No variant_id in request body
 */
exports.removeItem = async (req, res) => {
  try {
    console.log("Remove item request received with body:", req.body);
    const userId = req.user?.id;
    const sessionId = req.body.session_id;
    const { item_type, item_id } = req.body;
    // ❌ REMOVED: variant_id from destructuring

    const result = await cartService.removeItem(userId, sessionId, {
      item_type,
      item_id,
      // ❌ REMOVED: variant_id parameter
    });

    const response = new RemoveItemResponseDTO(result);

    res.status(200).json({
      success: true,
      message: "Item removed from cart successfully",
      data: response,
    });
  } catch (error) {
    console.error("Remove item error:", error);

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    res.status(500).json({
      success: false,
      message: "Error removing item from cart",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

/**
 * @desc    Clear cart
 * @route   DELETE /api/cart
 * @access  Protected (requires authentication)
 */
exports.clearCart = async (req, res) => {
  try {
    const userId = req.user?.id;
    const sessionId = req.query.session_id;

    const cart = await cartService.clearCart(userId, sessionId);
    const response = new CartResponseDTO(cart);

    res.status(200).json({
      success: true,
      message: "Cart cleared successfully",
      data: response,
    });
  } catch (error) {
    console.error("Clear cart error:", error);

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    res.status(500).json({
      success: false,
      message: "Error clearing cart",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

/**
 * @desc    Verify cart items availability and stock
 * @route   GET /api/cart/verify
 * @access  Public (optional auth)
 */
exports.verifyCart = async (req, res) => {
  try {
    const userId = req.user?.id;
    const sessionId = req.query.session_id;

    const verificationResult = await cartService.verifyCart(userId, sessionId);
    const response = new CartVerifyResponseDTO(verificationResult);

    res.status(200).json({
      success: true,
      message: response.is_valid
        ? "Cart is valid"
        : "Cart requires adjustments",
      data: response,
    });
  } catch (error) {
    console.error("Verify cart error:", error);

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    res.status(500).json({
      success: false,
      message: "Error verifying cart",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

/**
 * @desc    Check cart items - Get full details of products/packs with recommendations
 * @route   POST /api/cart/check
 * @access  Public (no authentication required)
 */
exports.checkCart = async (req, res) => {
  try {
    const { ids } = req.body;

    const checkResult = await cartService.checkCart(ids);
    const response = new CheckCartResponseDTO(checkResult);

    res.status(200).json({
      success: true,
      data: response,
    });
  } catch (error) {
    console.error("Check cart error:", error);

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    res.status(500).json({
      success: false,
      message: "Error checking cart items",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

/**
 * @desc    Merge guest cart with user cart after login/registration
 * @route   POST /api/cart/merge
 * @access  Protected (requires authentication)
 */
exports.mergeGuestCart = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { guest_cart_items } = req.body;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required to merge cart",
      });
    }

    const result = await cartService.mergeGuestCart(userId, guest_cart_items);
    const response = new MergeCartResponseDTO(result);

    res.status(200).json({
      success: true,
      message: "Guest cart merged successfully",
      data: response,
    });
  } catch (error) {
    console.error("Merge cart error:", error);

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    res.status(500).json({
      success: false,
      message: "Error merging guest cart",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};
