// controllers/packBannerController.js
const PackBanner = require("../models/PackBannerModel");
const ErrorResponseDTO = require("../dto/ErrorResponseDTO");
const { addPresignedUrlToPackBanner } = require("../middleware/upload");

class PackBannerController {
  /**
   * Get pack banner by page
   * GET /api/pack-banner/:page
   */
  async getPackBannerByPage(req, res) {
    try {
      const { page } = req.params;

      const packBanner = await PackBanner.findOne({
        page,
        status: true,
      }).lean();

      if (!packBanner) {
        return res.status(404).json({
          success: false,
          message: "Pack banner not found",
        });
      }

      // Add presigned URL
      const packBannerWithUrl = await addPresignedUrlToPackBanner(packBanner);

      return res.status(200).json({
        success: true,
        data: packBannerWithUrl,
      });
    } catch (error) {
      console.error("Get pack banner error:", error);
      return res.status(500).json({
        success: false,
        message: "An error occurred while fetching pack banner",
      });
    }
  }

  /**
   * Create or update pack banner
   * POST /api/pack-banner/:page
   */
  async createOrUpdatePackBanner(req, res) {
    try {
      const { page } = req.params;

      if (!req.processedFiles || req.processedFiles.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Image is required",
        });
      }

      const imageUrl = req.processedFiles[0].key;

      // Find and update or create new
      let packBanner = await PackBanner.findOne({ page });

      if (packBanner) {
        // Update existing
        const oldImageUrl = packBanner.image_url;
        packBanner.image_url = imageUrl;
        await packBanner.save();

        // Delete old image from S3
        if (oldImageUrl) {
          const { deleteImages } = require("../middleware/upload");
          await deleteImages([oldImageUrl]);
        }
      } else {
        // Create new
        packBanner = await PackBanner.create({
          page,
          image_url: imageUrl,
          status: true,
        });
      }

      // Add presigned URL
      const packBannerWithUrl = await addPresignedUrlToPackBanner(
        packBanner.toObject()
      );

      return res.status(200).json({
        success: true,
        message: packBanner
          ? "Pack banner updated successfully"
          : "Pack banner created successfully",
        data: packBannerWithUrl,
      });
    } catch (error) {
      console.error("Create/Update pack banner error:", error);
      return res.status(500).json({
        success: false,
        message: "An error occurred while saving pack banner",
      });
    }
  }

  /**
   * Delete pack banner
   * DELETE /api/pack-banner/:page
   */
  async deletePackBanner(req, res) {
    try {
      const { page } = req.params;

      const packBanner = await PackBanner.findOne({ page });

      if (!packBanner) {
        return res.status(404).json({
          success: false,
          message: "Pack banner not found",
        });
      }

      // Delete image from S3
      if (packBanner.image_url) {
        const { deleteImages } = require("../middleware/upload");
        await deleteImages([packBanner.image_url]);
      }

      await packBanner.deleteOne();

      return res.status(200).json({
        success: true,
        message: "Pack banner deleted successfully",
      });
    } catch (error) {
      console.error("Delete pack banner error:", error);
      return res.status(500).json({
        success: false,
        message: "An error occurred while deleting pack banner",
      });
    }
  }
}

module.exports = new PackBannerController();
