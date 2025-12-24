const packService = require("../services/packService");
const ErrorResponseDTO = require("../dto/ErrorResponseDTO");

class PackController {
  /**
   * Get all packs
   * GET /api/packs
   * Query params: page, limit, status, pack_type, category, is_featured, sort, search
   */
  async getAllPacks(req, res) {
    try {
      const {
        page = 1,
        limit = 12,
        status,
        pack_type,
        category,
        is_featured,
        sort,
        search,
      } = req.query;

      const filters = {
        status,
        pack_type,
        category,
        is_featured,
        sort,
        search,
      };

      const result = await packService.getAllPacks(
        parseInt(page),
        parseInt(limit),
        filters
      );

      // Get pack banner for all_packs page
      const PackBanner = require("../models/PackBannerModel");
      const { addPresignedUrlToPackBanner } = require("../middleware/upload");

      let packBanner = null;
      try {
        const packBannerData = await PackBanner.findOne({
          page: "all_packs",
          status: true,
        }).lean();
        if (packBannerData) {
          packBanner = await addPresignedUrlToPackBanner(packBannerData);
        }
      } catch (packBannerError) {
        console.log("No pack banner found:", packBannerError.message);
      }

      // Add pack banner to response
      return res.status(200).json({
        ...result,
        pack_banner: packBanner,
      });
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get all packs error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching packs", 500)
        );
    }
  }

  /**
   * Get pack by ID
   * GET /api/packs/:id
   */
  async getPackById(req, res) {
    try {
      const { id } = req.params;

      const result = await packService.getPackById(id);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get pack by ID error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching pack", 500)
        );
    }
  }

  /**
   * Get pack by slug
   * GET /api/packs/slug/:slug
   */
  async getPackBySlug(req, res) {
    try {
      const { slug } = req.params;

      const result = await packService.getPackBySlug(slug);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get pack by slug error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching pack", 500)
        );
    }
  }

  /**
   * Get featured pack
   * GET /api/packs/featured/current
   */
  async getFeaturedPack(req, res) {
    try {
      const result = await packService.getFeaturedPack();

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get featured pack error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while fetching featured pack",
            500
          )
        );
    }
  }

  /**
   * Get packs by category
   * GET /api/packs/category/:categoryId
   */
  async getPacksByCategory(req, res) {
    try {
      const { categoryId } = req.params;
      const { page = 1, limit = 12 } = req.query;

      const result = await packService.getPacksByCategory(
        categoryId,
        parseInt(page),
        parseInt(limit)
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get packs by category error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching packs", 500)
        );
    }
  }

  /**
   * Get packs by type
   * GET /api/packs/type/:packType
   */
  async getPacksByType(req, res) {
    try {
      const { packType } = req.params;
      const { page = 1, limit = 12 } = req.query;

      const result = await packService.getPacksByType(
        packType,
        parseInt(page),
        parseInt(limit)
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get packs by type error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching packs", 500)
        );
    }
  }

  /**
   * Get related packs
   * GET /api/packs/:id/related
   */
  async getRelatedPacks(req, res) {
    try {
      const { id } = req.params;
      const { limit = 4 } = req.query;

      const result = await packService.getRelatedPacks(id, parseInt(limit));

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get related packs error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while fetching related packs",
            500
          )
        );
    }
  }

  /**
   * Search packs
   * GET /api/packs/search
   */
  async searchPacks(req, res) {
    try {
      const { q, page = 1, limit = 12 } = req.query;

      if (!q) {
        return res
          .status(400)
          .json(new ErrorResponseDTO("Search query is required", 400));
      }

      const result = await packService.searchPacks(
        q,
        parseInt(page),
        parseInt(limit)
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Search packs error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while searching packs", 500)
        );
    }
  }

  /**
   * Get popular packs
   * GET /api/packs/popular
   */
  async getPopularPacks(req, res) {
    try {
      const { limit = 8 } = req.query;

      const result = await packService.getPopularPacks(parseInt(limit));

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get popular packs error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while fetching popular packs",
            500
          )
        );
    }
  }
}

module.exports = new PackController();
