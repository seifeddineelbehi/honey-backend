const mongoose = require("mongoose");

// ========== SUB-SCHEMAS ==========

// Product Snapshot Sub-Schema (stores product details at time of order)
// UPDATED: Removed variant-specific fields, added honey product fields
const productSnapshotSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    image: { type: String, required: true },
    volume: { type: String, required: true }, // e.g., "1Kg Bottle", "500g"
    sku: { type: String, required: true },
    // Honey-specific snapshot data
    nectarSource: { type: String },
    color: { type: String },
  },
  { _id: false }
);

// Pack Snapshot Sub-Schema (stores pack details at time of order)
const packSnapshotSchema = new mongoose.Schema(
  {
    titre: { type: String, required: true },
    image: { type: String, required: true },
    label: { type: String },
    products: [
      {
        title: { type: String, required: true },
        quantity: { type: Number, required: true },
      },
    ],
  },
  { _id: false }
);

// Order Item Sub-Schema - Updated to handle products without variants
const orderItemSchema = new mongoose.Schema(
  {
    itemType: {
      type: String,
      required: true,
      enum: ["product", "pack"],
    },
    // Product fields (only required when itemType is 'product')
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: function () {
        return this.itemType === "product";
      },
    },
    // ❌ REMOVED: variantId field - no longer needed
    productSnapshot: {
      type: productSnapshotSchema,
      required: function () {
        return this.itemType === "product";
      },
    },
    // Pack fields (only required when itemType is 'pack')
    pack: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Pack",
      required: function () {
        return this.itemType === "pack";
      },
    },
    packSnapshot: {
      type: packSnapshotSchema,
      required: function () {
        return this.itemType === "pack";
      },
    },
    // Common fields for both products and packs
    quantity: {
      type: Number,
      required: true,
      min: [1, "Quantity must be at least 1"],
    },
    price: {
      type: Number,
      required: true,
      min: [0, "Price cannot be negative"],
    },
    sale_price: {
      type: Number,
      min: [0, "Sale price cannot be negative"],
      default: null,
    },
    subtotal: {
      type: Number,
      required: true,
      min: [0, "Subtotal cannot be negative"],
    },
  },
  { _id: true }
);

// Shipping Address Sub-Schema
const shippingAddressSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    governorate: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    postalCode: {
      type: String,
      required: true,
      trim: true,
    },
    label: {
      type: String,
      trim: true,
    },
  },
  { _id: false }
);

// ========== MAIN ORDER SCHEMA ==========

const OrderSchema = new mongoose.Schema(
  {
    // ========== ORDER INFORMATION ==========
    orderNumber: {
      type: String,
      required: true,
      unique: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    isAnonymous: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: {
        values: [
          "pending",
          "confirmed",
          "processing",
          "shipped",
          "delivered",
          "cancelled",
        ],
        message: "{VALUE} is not a valid order status",
      },
      default: "pending",
    },

    // ========== ORDER ITEMS ==========
    items: {
      type: [orderItemSchema],
      required: [true, "Order must have at least one item"],
      validate: {
        validator: function (items) {
          return items && items.length > 0;
        },
        message: "Order must have at least one item",
      },
    },

    // ========== PRICING ==========
    subtotal: {
      type: Number,
      required: true,
      min: [0, "Subtotal cannot be negative"],
    },
    shippingCost: {
      type: Number,
      default: 0,
      min: [0, "Shipping cost cannot be negative"],
    },
    tax: {
      type: Number,
      default: 0,
      min: [0, "Tax cannot be negative"],
    },
    discount: {
      type: Number,
      default: 0,
      min: [0, "Discount cannot be negative"],
    },
    totalAmount: {
      type: Number,
      required: true,
      min: [0, "Total amount cannot be negative"],
    },

    // ========== SHIPPING & CONTACT ==========
    shippingAddress: {
      type: shippingAddressSchema,
      required: true,
    },

    // ========== PAYMENT ==========
    paymentMethod: {
      type: String,
      enum: {
        values: ["cash_on_delivery"],
        message: "{VALUE} is not a valid payment method",
      },
      default: "cash_on_delivery",
    },

    // ========== TIMESTAMPS ==========
    orderDate: {
      type: Date,
      default: Date.now,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },

    // ========== CUSTOMER NOTES (FOR ANONYMOUS ORDERS) ==========
    customerEmail: {
      type: String,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"],
    },
    customerPhone: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, "Notes cannot exceed 500 characters"],
    },
    cancellationReason: {
      type: String,
      trim: true,
      maxlength: [500, "Cancellation reason cannot exceed 500 characters"],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ========== INDEXES ==========
OrderSchema.index({ orderNumber: 1 });
OrderSchema.index({ user: 1, status: 1 });
OrderSchema.index({ orderDate: -1 });
OrderSchema.index({ status: 1, orderDate: -1 });
OrderSchema.index({ "shippingAddress.postalCode": 1 });

// ========== VIRTUALS ==========

// Check if order can be cancelled
OrderSchema.virtual("canBeCancelled").get(function () {
  return ["pending", "confirmed"].includes(this.status);
});

// Check if order is completed
OrderSchema.virtual("isCompleted").get(function () {
  return this.status === "delivered";
});

// Check if order is active (not cancelled or delivered)
OrderSchema.virtual("isActive").get(function () {
  return !["delivered", "cancelled"].includes(this.status);
});

// Get total items count
OrderSchema.virtual("totalItems").get(function () {
  return this.items.reduce((total, item) => total + item.quantity, 0);
});

// ========== INSTANCE METHODS ==========

/**
 * Calculates order totals
 */
OrderSchema.methods.calculateTotals = function () {
  this.subtotal = this.items.reduce((sum, item) => sum + item.subtotal, 0);
  this.totalAmount =
    this.subtotal + this.shippingCost + this.tax - this.discount;
  return this;
};

/**
 * Cancels the order
 */
OrderSchema.methods.cancel = function (reason) {
  if (!this.canBeCancelled) {
    throw new Error("Order cannot be cancelled at this stage");
  }

  this.status = "cancelled";
  this.cancelledAt = new Date();
  if (reason) {
    this.cancellationReason = reason;
  }

  return this.save();
};

/**
 * Updates order status
 */
OrderSchema.methods.updateStatus = function (newStatus) {
  const validTransitions = {
    pending: ["confirmed", "cancelled"],
    confirmed: ["processing", "cancelled"],
    processing: ["shipped", "cancelled"],
    shipped: ["delivered"],
    delivered: [],
    cancelled: [],
  };

  if (!validTransitions[this.status].includes(newStatus)) {
    throw new Error(`Cannot transition from ${this.status} to ${newStatus}`);
  }

  this.status = newStatus;

  if (newStatus === "cancelled") {
    this.cancelledAt = new Date();
  }

  return this;
};

// ========== STATIC METHODS ==========

/**
 * Generates a unique order number
 */
OrderSchema.statics.generateOrderNumber = async function () {
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, "0");

  // Find the last order of the current month
  const lastOrder = await this.findOne({
    orderNumber: new RegExp(`^ORD-${year}${month}`),
  }).sort({ orderNumber: -1 });

  let sequence = 1;
  if (lastOrder) {
    const lastSequence = parseInt(lastOrder.orderNumber.split("-")[2]);
    sequence = lastSequence + 1;
  }

  return `ORD-${year}${month}-${sequence.toString().padStart(6, "0")}`;
};

/**
 * Creates a new order from cart data
 */
OrderSchema.statics.createFromCart = async function (orderData) {
  const orderNumber = await this.generateOrderNumber();

  const order = new this({
    orderNumber,
    ...orderData,
  });

  order.calculateTotals();

  return order;
};

/**
 * Gets orders by user with pagination
 */
OrderSchema.statics.getUserOrders = function (userId, page = 1, limit = 10) {
  const skip = (page - 1) * limit;

  return this.find({ user: userId })
    .populate("items.product", "title slug")
    .populate("items.pack", "titre slug")
    .sort({ orderDate: -1 })
    .skip(skip)
    .limit(limit);
};

/**
 * Gets order statistics for a user
 */
OrderSchema.statics.getUserStats = async function (userId) {
  const stats = await this.aggregate([
    { $match: { user: new mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
        totalSpent: { $sum: "$totalAmount" },
      },
    },
  ]);

  const result = {
    totalOrders: 0,
    totalSpent: 0,
    statusCounts: {
      pending: 0,
      confirmed: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    },
  };

  stats.forEach((stat) => {
    result.totalOrders += stat.count;
    result.totalSpent += stat.totalSpent;
    result.statusCounts[stat._id] = stat.count;
  });

  return result;
};

/**
 * Gets recent orders (admin)
 */
OrderSchema.statics.getRecentOrders = function (limit = 20) {
  return this.find()
    .populate("user", "email firstName lastName")
    .populate("items.product", "title slug")
    .populate("items.pack", "titre slug")
    .sort({ orderDate: -1 })
    .limit(limit);
};

/**
 * Gets orders by status (admin)
 */
OrderSchema.statics.getOrdersByStatus = function (
  status,
  page = 1,
  limit = 20
) {
  const skip = (page - 1) * limit;

  return this.find({ status })
    .populate("user", "email firstName lastName")
    .populate("items.product", "title slug")
    .populate("items.pack", "titre slug")
    .sort({ orderDate: -1 })
    .skip(skip)
    .limit(limit);
};

/**
 * Search orders by various criteria
 */
OrderSchema.statics.searchOrders = function (searchTerm, page = 1, limit = 20) {
  const skip = (page - 1) * limit;

  return this.find({
    $or: [
      { orderNumber: { $regex: searchTerm, $options: "i" } },
      { customerEmail: { $regex: searchTerm, $options: "i" } },
      { "shippingAddress.firstName": { $regex: searchTerm, $options: "i" } },
      { "shippingAddress.lastName": { $regex: searchTerm, $options: "i" } },
    ],
  })
    .populate("user", "email firstName lastName")
    .populate("items.product", "title slug")
    .populate("items.pack", "titre slug")
    .sort({ orderDate: -1 })
    .skip(skip)
    .limit(limit);
};

// ========== MIDDLEWARE ==========

// Calculate item subtotals before validation
OrderSchema.pre("validate", function (next) {
  this.items.forEach((item) => {
    const price = item.sale_price || item.price;
    item.subtotal = price * item.quantity;
  });
  next();
});

// Update product/pack order statistics after save
OrderSchema.post("save", async function (doc) {
  const Product = mongoose.model("Product");
  const Pack = mongoose.model("Pack");

  for (const item of doc.items) {
    if (item.itemType === "product" && item.product) {
      // UPDATED: Increment at product level (no variant)
      await Product.findByIdAndUpdate(item.product, {
        $inc: {
          orders_count: 1,
          order_amount: item.subtotal,
        },
      });
    } else if (item.itemType === "pack" && item.pack) {
      await Pack.findByIdAndUpdate(item.pack, {
        $inc: {
          orders_count: 1,
        },
      });
    }
  }
});

// Update user's orders array after save
OrderSchema.post("save", async function (doc) {
  if (doc.user && !doc.isAnonymous) {
    const User = mongoose.model("User");
    await User.findByIdAndUpdate(doc.user, {
      $addToSet: { orders: doc._id },
    });
  }
});

module.exports = mongoose.model("Order", OrderSchema);
