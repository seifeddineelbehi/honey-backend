// models/PackBannerModel.js
const mongoose = require("mongoose");

const packBannerSchema = new mongoose.Schema(
  {
    page: {
      type: String,
      enum: ["all_packs", "all_products", "home"],
      required: true,
      unique: true,
    },
    image_url: {
      type: String,
      required: [true, "Image URL is required"],
    },
    status: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index
packBannerSchema.index({ page: 1, status: 1 });

module.exports = mongoose.model("PackBanner", packBannerSchema);
