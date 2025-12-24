const mongoose = require("mongoose");

// Schema for flags/reports
const flagReportSchema = new mongoose.Schema(
  {
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    reportedByName: { type: String, required: true },
    reason: {
      type: String,
      enum: [
        "inappropriate_language",
        "spam",
        "fake_review",
        "offensive_content",
        "other",
      ],
      required: true,
    },
    details: { type: String, default: null },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: true }
);

// Schema for moderation actions
const moderationActionSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ["hidden", "deleted", "approved", "pending"],
      required: true,
    },
    moderatorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    moderatorName: { type: String, required: true },
    reason: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

// Schema for admin response
const adminResponseSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    date: { type: Date, default: Date.now },
    respondedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { _id: false }
);

// Schema for review image
const reviewImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    alt: { type: String, default: "Image de l'avis" },
  },
  { _id: false }
);

// Main Review Schema
const reviewSchema = new mongoose.Schema(
  {
    // Support both products and packs
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: function () {
        return !this.pack; // Required if pack is not set
      },
    },
    pack: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Pack",
      required: function () {
        return !this.product; // Required if product is not set
      },
    },
    // Type field to easily distinguish
    reviewType: {
      type: String,
      enum: ["product", "pack"],
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "L'utilisateur est requis"],
    },
    userName: {
      type: String,
      required: [true, "Le nom d'utilisateur est requis"],
      trim: true,
    },
    rating: {
      type: Number,
      required: [true, "La note est requise"],
      min: [1, "La note minimale est 1"],
      max: [5, "La note maximale est 5"],
    },
    comment: {
      type: String,
      required: [true, "Le commentaire est requis"],
      trim: true,
      maxlength: [1000, "Le commentaire ne peut pas dépasser 1000 caractères"],
    },
    image: {
      type: reviewImageSchema,
      default: null,
    },
    helpful: {
      type: Number,
      default: 0,
      min: 0,
    },
    notHelpful: {
      type: Number,
      default: 0,
      min: 0,
    },
    helpfulBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    notHelpfulBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    isVerifiedPurchase: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: {
        values: ["pending", "published", "hidden", "deleted"],
        message: "{VALUE} n'est pas un statut valide",
      },
      default: "pending",
    },
    flags: {
      count: {
        type: Number,
        default: 0,
        min: 0,
      },
      reports: {
        type: [flagReportSchema],
        default: [],
        select: false, // Not selected by default - ADMIN ONLY
      },
    },
    moderationAction: {
      type: moderationActionSchema,
      default: null,
      select: false, // Not selected by default - ADMIN ONLY
    },
    adminResponse: {
      type: adminResponseSchema,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound indexes
reviewSchema.index({ product: 1, status: 1 });
reviewSchema.index({ pack: 1, status: 1 });
reviewSchema.index({ product: 1, rating: 1 });
reviewSchema.index({ pack: 1, rating: 1 });
reviewSchema.index(
  { user: 1, product: 1 },
  {
    unique: true,
    partialFilterExpression: { product: { $exists: true, $ne: null } },
  }
);

reviewSchema.index(
  { user: 1, pack: 1 },
  {
    unique: true,
    partialFilterExpression: { pack: { $exists: true, $ne: null } },
  }
);
reviewSchema.index({ status: 1, createdAt: -1 });
reviewSchema.index({ "flags.count": 1 });
reviewSchema.index({ reviewType: 1, status: 1 });

// Validation: Ensure either product or pack is set, but not both
reviewSchema.pre("validate", function (next) {
  if (this.product && this.pack) {
    next(new Error("A review cannot be for both a product and a pack"));
  }
  if (!this.product && !this.pack) {
    next(new Error("A review must be for either a product or a pack"));
  }

  // Set reviewType based on what's set
  if (this.product) {
    this.reviewType = "product";
  } else if (this.pack) {
    this.reviewType = "pack";
  }

  next();
});

// Pre-save middleware
reviewSchema.pre("save", function (next) {
  // Auto-publish reviews without flags
  if (this.isNew && this.flags.count === 0) {
    this.status = "published";
  }

  // If review is flagged 3+ times, set to pending
  if (this.flags.count >= 3 && this.status === "published") {
    this.status = "pending";
  }

  next();
});

// Instance methods
reviewSchema.methods.markAsHelpful = function (userId) {
  if (!this.helpfulBy.includes(userId)) {
    this.helpfulBy.push(userId);
    this.helpful += 1;

    // Remove from notHelpfulBy if present
    const notHelpfulIndex = this.notHelpfulBy.indexOf(userId);
    if (notHelpfulIndex > -1) {
      this.notHelpfulBy.splice(notHelpfulIndex, 1);
      this.notHelpful = Math.max(0, this.notHelpful - 1);
    }
  }
  return this.save();
};

reviewSchema.methods.markAsNotHelpful = function (userId) {
  if (!this.notHelpfulBy.includes(userId)) {
    this.notHelpfulBy.push(userId);
    this.notHelpful += 1;

    // Remove from helpfulBy if present
    const helpfulIndex = this.helpfulBy.indexOf(userId);
    if (helpfulIndex > -1) {
      this.helpfulBy.splice(helpfulIndex, 1);
      this.helpful = Math.max(0, this.helpful - 1);
    }
  }
  return this.save();
};

reviewSchema.methods.addFlag = function (flagData) {
  this.flags.reports.push(flagData);
  this.flags.count += 1;
  return this.save();
};

reviewSchema.methods.addModerationAction = function (actionData) {
  this.moderationAction = actionData;
  this.status = actionData.action;
  return this.save();
};

reviewSchema.methods.addAdminResponse = function (responseData) {
  this.adminResponse = responseData;
  return this.save();
};

// Static methods for products
reviewSchema.statics.getProductStats = async function (productId) {
  const stats = await this.aggregate([
    {
      $match: {
        product: new mongoose.Types.ObjectId(productId),
        status: "published",
        reviewType: "product",
      },
    },
    {
      $group: {
        _id: null,
        totalReviews: { $sum: 1 },
        averageRating: { $avg: "$rating" },
        ratingSum: { $sum: "$rating" },
        ratingDistribution: {
          $push: "$rating",
        },
      },
    },
  ]);

  if (stats.length === 0) {
    return {
      totalReviews: 0,
      averageRating: 0,
      ratingSum: 0,
      ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    };
  }

  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  stats[0].ratingDistribution.forEach((rating) => {
    distribution[rating] += 1;
  });

  return {
    totalReviews: stats[0].totalReviews,
    averageRating: Math.round(stats[0].averageRating * 10) / 10,
    ratingSum: stats[0].ratingSum,
    ratingDistribution: distribution,
  };
};

// Static methods for packs
reviewSchema.statics.getPackStats = async function (packId) {
  const stats = await this.aggregate([
    {
      $match: {
        pack: new mongoose.Types.ObjectId(packId),
        status: "published",
        reviewType: "pack",
      },
    },
    {
      $group: {
        _id: null,
        totalReviews: { $sum: 1 },
        averageRating: { $avg: "$rating" },
        ratingSum: { $sum: "$rating" },
        ratingDistribution: {
          $push: "$rating",
        },
      },
    },
  ]);

  if (stats.length === 0) {
    return {
      totalReviews: 0,
      averageRating: 0,
      ratingSum: 0,
      ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    };
  }

  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  stats[0].ratingDistribution.forEach((rating) => {
    distribution[rating] += 1;
  });

  return {
    totalReviews: stats[0].totalReviews,
    averageRating: Math.round(stats[0].averageRating * 10) / 10,
    ratingSum: stats[0].ratingSum,
    ratingDistribution: distribution,
  };
};

reviewSchema.statics.getPendingReviews = function (limit = 20) {
  return this.find({ status: "pending" })
    .populate("product", "title slug")
    .populate("pack", "titre slug")
    .populate("user", "name email")
    .sort({ createdAt: -1 })
    .limit(limit);
};

reviewSchema.statics.getFlaggedReviews = function (limit = 20) {
  return this.find({ "flags.count": { $gt: 0 } })
    .select("+flags.reports +moderationAction")
    .populate("product", "title slug")
    .populate("pack", "titre slug")
    .populate("user", "name email")
    .sort({ "flags.count": -1, createdAt: -1 })
    .limit(limit);
};

module.exports = mongoose.model("Review", reviewSchema);
