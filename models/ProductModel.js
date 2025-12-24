const mongoose = require("mongoose");
const slugPlugin = require("../utils/plugins/slugPlugin");

// Schema for product images
const productImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    alt: { type: String, required: true },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: false }
);

// Schema for honey-specific attributes
const honeyAttributesSchema = new mongoose.Schema(
  {
    nectar_source: {
      type: String,
      required: [true, "La source de nectar est requise"],
      trim: true,
      // Examples: "Sidr Tree", "Orange Blossom", "Acacia", "Wildflower"
    },
    harvest_season: {
      type: String,
      trim: true,
      // Examples: "From October to November", "Spring", "Summer"
    },
    color: {
      type: String,
      required: [true, "La couleur est requise"],
      trim: true,
      // Examples: "Golden color that will gradually darken over time", "Dark amber", "Light yellow"
    },
    smell: {
      type: String,
      trim: true,
      // Examples: "A pungent aroma reminiscent of the blooming Sidr flower"
    },
    taste: {
      type: String,
      trim: true,
      // Examples: "Rich and lavish buttery sweet taste"
    },
    consistency: {
      type: String,
      trim: true,
      // Examples: "Dense and viscous, with a thick consistency and a smooth texture"
    },
    health_benefits: {
      type: [String],
      default: [],
      // Examples: ["Relief for throat irritation and respiratory discomfort", "Synergistic effect in promoting overall wellness"]
    },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Le titre est requis"],
      trim: true,
      maxlength: [200, "Le titre ne peut pas dépasser 200 caractères"],
    },
    subtitle: {
      type: String,
      trim: true,
      maxlength: [200, "Le sous-titre ne peut pas dépasser 200 caractères"],
      default: "",
    },
    short_description: {
      type: String,
      required: [true, "La description courte est requise"],
      maxlength: [
        500,
        "La description courte ne peut pas dépasser 500 caractères",
      ],
    },
    description: {
      type: String,
      required: [true, "La description est requise"],
    },

    // Honey-specific attributes
    honey_attributes: {
      type: honeyAttributesSchema,
      required: [true, "Les attributs du miel sont requis"],
    },

    // Product details
    volume: {
      type: String,
      required: [true, "Le volume est requis"],
      trim: true,
      // Examples: "250g", "500g", "1Kg Bottle", "2Kg"
    },

    sku: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: [0, "La quantité ne peut pas être négative"],
      default: 0,
    },

    price: {
      type: Number,
      required: true,
      min: [0, "Le prix ne peut pas être négatif"],
    },

    sale_price: {
      type: Number,
      min: [0, "Le prix de vente ne peut pas être négatif"],
      default: null,
      validate: {
        validator: function (value) {
          return !value || value < this.price;
        },
        message: "Le prix de vente doit être inférieur au prix normal",
      },
    },

    sale_starts_at: { type: Date, default: null },
    sale_expired_at: { type: Date, default: null },

    imgs: {
      type: [productImageSchema],
      required: [true, "Au moins une image est requise"],
      validate: {
        validator: function (imgs) {
          return imgs && imgs.length > 0;
        },
        message: "Au moins une image est requise",
      },
    },

    // Multiple subcategories support
    subcategories: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "SubCategory",
        required: [true, "Au moins une sous-catégorie est requise"],
        validate: {
          validator: function (subcategories) {
            return subcategories && subcategories.length > 0;
          },
          message: "Au moins une sous-catégorie est requise",
        },
      },
    ],

    is_featured: { type: Boolean, default: false },
    is_heroProduct: { type: Boolean, default: false },
    is_best_seller: { type: Boolean, default: false },
    is_organic: { type: Boolean, default: false }, // New: for organic certification
    is_raw: { type: Boolean, default: true }, // New: raw vs processed honey

    stock_status: {
      type: String,
      enum: {
        values: ["in_stock", "out_of_stock", "pre_order", "limited_stock"],
        message: "{VALUE} n'est pas un statut de stock valide",
      },
      default: "in_stock",
    },
    status: { type: Boolean, default: true },
    tags: { type: [String], default: [] },
    related_products: [
      { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
    ],

    // Origin/Location information
    origin_country: { type: String, trim: true }, // e.g., "UAE", "Yemen", "Turkey"
    origin_region: { type: String, trim: true }, // Specific region within country

    // Certifications
    certifications: {
      type: [String],
      default: [],
      // Examples: ["Organic", "Halal", "Non-GMO", "Quality Tested"]
    },

    // Order statistics
    orders_count: { type: Number, default: 0, min: 0 },
    order_amount: { type: Number, default: 0, min: 0 },

    // Review statistics (calculated dynamically from Review collection)
    reviews_count: { type: Number, default: 0, min: 0 },
    reviews_published: { type: Number, default: 0, min: 0 },
    reviews_hidden: { type: Number, default: 0, min: 0 },
    reviews_pending: { type: Number, default: 0, min: 0 },
    rating_sum: { type: Number, default: 0, min: 0 },

    can_review: { type: Boolean, default: true }, // Changed default to true for honey products

    created_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: [true, "Le créateur du produit est requis"],
    },
    status_changed_at: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual to calculate average rating
productSchema.virtual("averageRating").get(function () {
  if (this.reviews_published === 0) return 0;
  return Math.round((this.rating_sum / this.reviews_published) * 10) / 10;
});

// Virtual to calculate total reviews (all statuses)
productSchema.virtual("totalReviews").get(function () {
  return this.reviews_count;
});

// Virtual for reviews (reference to Review model)
productSchema.virtual("reviews", {
  ref: "Review",
  localField: "_id",
  foreignField: "product",
  match: { status: "published" },
  options: { sort: { createdAt: -1 } },
});

// Apply slug plugin
productSchema.plugin(slugPlugin, {
  source: "title",
  slugField: "slug",
  unique: true,
  permanent: false,
  update: true,
});

// Indexes
productSchema.index({ is_best_seller: 1, status: 1 });
productSchema.index({ is_heroProduct: 1, status: 1 });
productSchema.index({ is_featured: 1, status: 1 });
productSchema.index({ status: 1 });
productSchema.index({ subcategories: 1 }); // Multiple subcategories
productSchema.index({ createdAt: -1 });
productSchema.index({ title: 1, status: 1 });
productSchema.index({ sku: 1 });
productSchema.index({ reviews_published: -1 });
productSchema.index({ rating_sum: -1 });
productSchema.index({ "honey_attributes.nectar_source": 1 }); // New: search by nectar source
productSchema.index({ is_organic: 1, status: 1 }); // New: filter organic products
productSchema.index({ origin_country: 1 }); // New: search by origin

// Pre-save middleware
productSchema.pre("save", function (next) {
  if (this.isModified("status")) {
    this.status_changed_at = new Date();
  }

  // Update stock_status based on quantity
  if (this.quantity === 0) {
    this.stock_status = "out_of_stock";
  } else if (this.quantity <= 10) {
    this.stock_status = "limited_stock";
  } else if (this.stock_status === "out_of_stock" && this.quantity > 0) {
    this.stock_status = "in_stock";
  }

  next();
});

// Instance methods
productSchema.methods.isOnSale = function () {
  if (!this.sale_price) return false;
  const now = new Date();
  if (this.sale_starts_at && now < this.sale_starts_at) return false;
  if (this.sale_expired_at && now > this.sale_expired_at) return false;
  return true;
};

productSchema.methods.getDiscountPercentage = function () {
  if (!this.sale_price) return 0;
  const discount = ((this.price - this.sale_price) / this.price) * 100;
  return Math.round(discount);
};

productSchema.methods.getCurrentPrice = function () {
  return this.isOnSale() ? this.sale_price : this.price;
};

productSchema.methods.isInStock = function () {
  return this.quantity > 0;
};

// Methods for reviews
productSchema.methods.updateReviewStats = async function () {
  const Review = mongoose.model("Review");

  const stats = await Review.aggregate([
    { $match: { product: this._id } },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
        ratingSum: { $sum: "$rating" },
      },
    },
  ]);

  // Reset counters
  this.reviews_count = 0;
  this.reviews_published = 0;
  this.reviews_hidden = 0;
  this.reviews_pending = 0;
  this.rating_sum = 0;

  // Update counters based on stats
  stats.forEach((stat) => {
    this.reviews_count += stat.count;

    if (stat._id === "published") {
      this.reviews_published = stat.count;
      this.rating_sum = stat.ratingSum;
    } else if (stat._id === "hidden") {
      this.reviews_hidden = stat.count;
    } else if (stat._id === "pending") {
      this.reviews_pending = stat.count;
    }
  });

  return this.save();
};

// Static methods
productSchema.statics.findBestSellers = function (limit = 4) {
  return this.find({ is_best_seller: true, status: true })
    .limit(limit)
    .populate("subcategories")
    .select(
      "title slug subtitle price sale_price volume imgs honey_attributes"
    );
};

productSchema.statics.findFeatured = function () {
  return this.findOne({ is_featured: true, status: true })
    .populate("subcategories")
    .select(
      "title slug subtitle short_description price sale_price volume imgs honey_attributes"
    );
};

productSchema.statics.findWithPublishedReviews = function (productId) {
  return this.findById(productId)
    .populate("subcategories")
    .populate({
      path: "reviews",
      match: { status: "published" },
      options: { sort: { createdAt: -1 } },
    });
};

productSchema.statics.findByNectarSource = function (
  nectarSource,
  options = {}
) {
  const query = {
    "honey_attributes.nectar_source": new RegExp(nectarSource, "i"),
    status: true,
  };

  return this.find(query)
    .populate("subcategories")
    .limit(options.limit || 10)
    .sort(options.sort || { createdAt: -1 });
};

productSchema.statics.findBySubCategories = function (
  subCategoryIds,
  options = {}
) {
  const query = {
    subcategories: { $in: subCategoryIds },
    status: true,
  };

  return this.find(query)
    .populate("subcategories")
    .limit(options.limit || 10)
    .sort(options.sort || { createdAt: -1 });
};

productSchema.statics.findOrganic = function (limit = 10) {
  return this.find({ is_organic: true, status: true })
    .populate("subcategories")
    .limit(limit)
    .sort({ createdAt: -1 });
};

module.exports = mongoose.model("Product", productSchema);
