const mongoose = require("mongoose");
const slugPlugin = require("../utils/plugins/slugPlugin");

const packProductSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    quantity: { type: Number, default: 1, min: 1 },
  },
  { _id: false }
);

const packSchema = new mongoose.Schema(
  {
    titre: {
      type: String,
      required: [true, "Le titre est requis"],
      trim: true,
      maxlength: [200, "Le titre ne peut pas dépasser 200 caractères"],
    },
    // ❌ Retirer la définition de slug
    label: { type: String, default: "NOS ROUTINES", trim: true },
    short_description: { type: String, trim: true },
    description: { type: String, trim: true },
    image_url: [
      {
        url: { type: String, required: true },
        alt: { type: String, required: true },
        isPrimary: { type: Boolean, default: false },
      },
    ],
    products: {
      type: [packProductSchema],
      validate: {
        validator: function (products) {
          return products && products.length > 0;
        },
        message: "Au moins un produit est requis dans le pack",
      },
    },
    pack_price: {
      type: Number,
      required: [true, "Le prix du pack est requis"],
      min: 0,
    },
    pack_sale_price: {
      type: Number,
      required: [true, "Le prix du pack est requis"],
      min: 0,
    },
    pack_type: {
      type: String,
      enum: ["routine", "bundle", "gift_set", "trial_kit"],
      default: "routine",
    },
    status: { type: Boolean, default: true },
    is_featured: { type: Boolean, default: false },
    stock_status: {
      type: String,
      enum: ["in_stock", "out_of_stock", "limited_stock"],
      default: "in_stock",
    },
    sale_starts_at: { type: Date, default: null },
    sale_expired_at: { type: Date, default: null },
    quantity_available: { type: Number, default: 0, min: 0 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    tags: [String],
    orders_count: { type: Number, default: 0, min: 0 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ✅ Appliquer le plugin slug
packSchema.plugin(slugPlugin, {
  source: "titre",
  slugField: "slug",
  unique: true,
  permanent: false,
  update: true,
});

// Index
packSchema.index({ status: 1 });
packSchema.index({ is_featured: 1 });

// Virtual
packSchema.virtual("savings").get(function () {
  return this.original_price - this.pack_price;
});

// Méthodes statiques
packSchema.statics.findActive = function (limit) {
  let query = this.find({ status: true })
    .populate({
      path: "products.product",
      select: "title slug price sale_price images subtitle",
    })
    .sort("-createdAt");

  if (limit) query = query.limit(limit);
  return query;
};
packSchema.index({ titre: 1, status: 1 });

packSchema.statics.findFeatured = function () {
  return this.findOne({ is_featured: true, status: true }).populate({
    path: "products.product",
    select: "title slug price sale_price images subtitle",
  });
};

module.exports = mongoose.model("Pack", packSchema);
