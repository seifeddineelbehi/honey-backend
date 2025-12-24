const mongoose = require("mongoose");

// UPDATED: Removed variant_id requirement for products
const cartItemSchema = new mongoose.Schema(
  {
    item_type: {
      type: String,
      enum: ["product", "pack"],
      required: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: function () {
        return this.item_type === "product";
      },
    },
    pack: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Pack",
      required: function () {
        return this.item_type === "pack";
      },
    },
    // ❌ REMOVED: variant_id field - no longer needed for honey products
    quantity: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
    },
    price: {
      type: Number,
      required: true,
    },
    sale_price: {
      type: Number,
      default: null,
    },
  },
  { _id: false }
);

const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
      default: null,
    },
    session_id: {
      type: String,
      required: false,
    },
    items: {
      type: [cartItemSchema],
      default: [],
    },
    subtotal: {
      type: Number,
      default: 0,
      min: 0,
    },
    total: {
      type: Number,
      default: 0,
      min: 0,
    },
    discount: {
      type: Number,
      default: 0,
      min: 0,
    },
    expires_at: {
      type: Date,
      default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Index composé pour recherche rapide
cartSchema.index({ user: 1, session_id: 1 });
cartSchema.index({ expires_at: 1 });

// Virtual pour le nombre total d'articles
cartSchema.virtual("items_count").get(function () {
  return this.items.reduce((total, item) => total + item.quantity, 0);
});

// Méthode pour calculer les totaux
cartSchema.methods.calculateTotals = function () {
  this.subtotal = this.items.reduce((total, item) => {
    const price = item.sale_price || item.price;
    return total + price * item.quantity;
  }, 0);

  this.total = this.subtotal - this.discount;
  return this;
};

// UPDATED: Simplified method - no variant matching needed
cartSchema.methods.findItemIndex = function (itemType, itemId) {
  return this.items.findIndex((item) => {
    // Basic type check
    if (item.item_type !== itemType) {
      return false;
    }

    if (itemType === "product") {
      // For products, only match product ID (no variant)
      return (
        item.product && itemId && item.product.toString() === itemId.toString()
      );
    } else if (itemType === "pack") {
      // For packs, only match pack ID
      return item.pack && itemId && item.pack.toString() === itemId.toString();
    }

    return false;
  });
};

// Nettoyer les paniers expirés
cartSchema.statics.cleanExpired = function () {
  return this.deleteMany({ expires_at: { $lt: new Date() } });
};

module.exports = mongoose.model("Cart", cartSchema);
