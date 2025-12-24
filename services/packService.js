const Pack = require("../models/PackModel");
const ErrorResponseDTO = require("../dto/ErrorResponseDTO");
const {
  PackResponseDTO,
  PackListResponseDTO,
  PackSummaryDTO,
} = require("../dto/PackDTOs");
const {
  addPresignedUrlsToPack,
  addPresignedUrlsToPacks,
} = require("../middleware/upload");

class PackService {
  /**
   * Get all packs with filtering and pagination
   */
  async getAllPacks(page = 1, limit = 12, filters = {}) {
    try {
      const query = {};

      if (filters.status !== undefined) {
        query.status = filters.status === "true";
      } else {
        query.status = true;
      }

      if (filters.pack_type) {
        query.pack_type = filters.pack_type;
      }

      if (filters.category) {
        query.category = filters.category;
      }

      if (filters.is_featured !== undefined) {
        query.is_featured = filters.is_featured === "true";
      }

      if (filters.search) {
        query.titre = { $regex: filters.search, $options: "i" };
      }

      const skip = (page - 1) * limit;

      let sortOption = { createdAt: -1 };

      if (filters.sort) {
        switch (filters.sort) {
          case "price_asc":
            sortOption = { pack_price: 1 };
            break;
          case "price_desc":
            sortOption = { pack_price: -1 };
            break;
          case "popular":
            sortOption = { orders_count: -1 };
            break;
          case "newest":
            sortOption = { createdAt: -1 };
            break;
          case "oldest":
            sortOption = { createdAt: 1 };
            break;
        }
      }

      const [packs, total] = await Promise.all([
        Pack.find(query)
          .populate({
            path: "products.product",
            select: "title slug variants subtitle stock_status  subcategory",
            populate: {
              path: "subcategory",
              select: "titre",
            },
          })
          .populate("category", "titre slug image_url")
          .sort(sortOption)
          .skip(skip)
          .limit(limit)
          .lean(),
        Pack.countDocuments(query),
      ]);

      // Add presigned URLs
      const packsWithUrls = await addPresignedUrlsToPacks(packs);

      return new PackListResponseDTO(packsWithUrls, total, page, limit);
    } catch (error) {
      console.error("Get all packs error:", error);
      throw new ErrorResponseDTO("An error occurred while fetching packs", 500);
    }
  }

  /**
   * Get pack by ID
   */
  async getPackById(packId) {
    try {
      const pack = await Pack.findOne({
        _id: packId,
        status: true,
      })
        .populate({
          path: "products.product",
          select:
            "title slug variants subtitle stock_status short_description  subcategory",
          populate: {
            path: "subcategory",
            select: "titre",
          },
        })
        .populate("category", "titre slug image_url")
        .lean();

      if (!pack) {
        throw new ErrorResponseDTO("Pack not found", 404);
      }

      // Add presigned URLs
      const packWithUrls = await addPresignedUrlsToPack(pack);

      return new PackResponseDTO(packWithUrls);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) throw error;
      console.error("Get pack by ID error:", error);
      throw new ErrorResponseDTO("An error occurred while fetching pack", 500);
    }
  }

  /**
   * Get pack by slug
   */
  async getPackBySlug(slug) {
    try {
      const pack = await Pack.findOne({
        slug: slug,
        status: true,
      })
        .populate({
          path: "products.product",
          select:
            "title slug variants subtitle stock_status short_description subcategory",
          populate: {
            path: "subcategory",
            select: "titre",
          },
        })
        .populate("category", "titre slug image_url")
        .lean();

      if (!pack) {
        throw new ErrorResponseDTO("Pack not found", 404);
      }

      // Add presigned URLs
      const packWithUrls = await addPresignedUrlsToPack(pack);

      return new PackResponseDTO(packWithUrls);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) throw error;
      console.error("Get pack by slug error:", error);
      throw new ErrorResponseDTO("An error occurred while fetching pack", 500);
    }
  }

  /**
   * Get featured pack
   */
  async getFeaturedPack() {
    try {
      const pack = await Pack.findOne({
        is_featured: true,
        status: true,
      })
        .populate({
          path: "products.product",
          select:
            "title slug variants subtitle stock_status short_description subcategory",
          populate: {
            path: "subcategory",
            select: "titre",
          },
        })
        .populate("category", "titre slug image_url")
        .sort({ createdAt: -1 })
        .lean();

      if (!pack) {
        throw new ErrorResponseDTO("No featured pack found", 404);
      }

      // Add presigned URLs
      const packWithUrls = await addPresignedUrlsToPack(pack);

      return new PackResponseDTO(packWithUrls);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) throw error;
      console.error("Get featured pack error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while fetching featured pack",
        500
      );
    }
  }

  /**
   * Get packs by category
   */
  async getPacksByCategory(categoryId, page = 1, limit = 12) {
    try {
      const skip = (page - 1) * limit;

      const [packs, total] = await Promise.all([
        Pack.find({ category: categoryId, status: true })
          .populate({
            path: "products.product",
            select: "title slug variants subtitle subcategory",
            populate: {
              path: "subcategory",
              select: "titre",
            },
          })
          .populate("category", "titre slug image_url")
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Pack.countDocuments({ category: categoryId, status: true }),
      ]);

      // Add presigned URLs
      const packsWithUrls = await addPresignedUrlsToPacks(packs);

      return new PackListResponseDTO(packsWithUrls, total, page, limit);
    } catch (error) {
      console.error("Get packs by category error:", error);
      throw new ErrorResponseDTO("An error occurred while fetching packs", 500);
    }
  }

  /**
   * Get packs by type
   */
  async getPacksByType(packType, page = 1, limit = 12) {
    try {
      const validTypes = ["routine", "bundle", "gift_set", "trial_kit"];

      if (!validTypes.includes(packType)) {
        throw new ErrorResponseDTO("Invalid pack type", 400);
      }

      const skip = (page - 1) * limit;

      const [packs, total] = await Promise.all([
        Pack.find({ pack_type: packType, status: true })
          .populate({
            path: "products.product",
            select: "title slug variants subtitle subcategory",
            populate: {
              path: "subcategory",
              select: "titre",
            },
          })
          .populate("category", "titre slug image_url")
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Pack.countDocuments({ pack_type: packType, status: true }),
      ]);

      // Add presigned URLs
      const packsWithUrls = await addPresignedUrlsToPacks(packs);

      return new PackListResponseDTO(packsWithUrls, total, page, limit);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) throw error;
      console.error("Get packs by type error:", error);
      throw new ErrorResponseDTO("An error occurred while fetching packs", 500);
    }
  }

  /**
   * Get related packs
   */
  async getRelatedPacks(packId, limit = 4) {
    try {
      const pack = await Pack.findById(packId);

      if (!pack) {
        throw new ErrorResponseDTO("Pack not found", 404);
      }

      const query = {
        _id: { $ne: packId },
        status: true,
        $or: [],
      };

      if (pack.category) {
        query.$or.push({ category: pack.category });
      }

      query.$or.push({ pack_type: pack.pack_type });

      if (query.$or.length === 0) {
        delete query.$or;
      }

      const relatedPacks = await Pack.find(query)
        .populate({
          path: "products.product",
          select: "title slug variants subtitle subcategory",
          populate: {
            path: "subcategory",
            select: "titre",
          },
        })
        .populate("category", "titre slug image_url")
        .sort({ orders_count: -1, createdAt: -1 })
        .limit(limit)
        .lean();

      // Add presigned URLs
      const packsWithUrls = await addPresignedUrlsToPacks(relatedPacks);

      return {
        success: true,
        data: packsWithUrls.map((p) => new PackSummaryDTO(p)),
        count: packsWithUrls.length,
      };
    } catch (error) {
      if (error instanceof ErrorResponseDTO) throw error;
      console.error("Get related packs error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while fetching related packs",
        500
      );
    }
  }

  /**
   * Search packs
   */
  async searchPacks(searchQuery, page = 1, limit = 12) {
    try {
      if (!searchQuery || searchQuery.trim().length === 0) {
        throw new ErrorResponseDTO("Search query is required", 400);
      }

      const skip = (page - 1) * limit;

      const query = {
        status: true,
        $or: [
          { titre: { $regex: searchQuery, $options: "i" } },
          { short_description: { $regex: searchQuery, $options: "i" } },
          { description: { $regex: searchQuery, $options: "i" } },
          { tags: { $in: [new RegExp(searchQuery, "i")] } },
        ],
      };

      const [packs, total] = await Promise.all([
        Pack.find(query)
          .populate({
            path: "products.product",
            select: "title slug variants subtitle subcategory",
            populate: {
              path: "subcategory",
              select: "titre",
            },
          })
          .populate("category", "titre slug image_url")
          .sort({ orders_count: -1, createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Pack.countDocuments(query),
      ]);

      // Add presigned URLs
      const packsWithUrls = await addPresignedUrlsToPacks(packs);

      return new PackListResponseDTO(packsWithUrls, total, page, limit);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) throw error;
      console.error("Search packs error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while searching packs",
        500
      );
    }
  }

  /**
   * Get popular packs
   */
  async getPopularPacks(limit = 8) {
    try {
      const packs = await Pack.find({ status: true })
        .populate({
          path: "products.product",
          select: "title slug variants subtitle subcategory",
          populate: {
            path: "subcategory",
            select: "titre",
          },
        })
        .populate("category", "titre slug image_url")
        .sort({ orders_count: -1, createdAt: -1 })
        .limit(limit)
        .lean();

      // Add presigned URLs
      const packsWithUrls = await addPresignedUrlsToPacks(packs);

      return {
        success: true,
        data: packsWithUrls.map((p) => new PackSummaryDTO(p)),
        count: packsWithUrls.length,
      };
    } catch (error) {
      console.error("Get popular packs error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while fetching popular packs",
        500
      );
    }
  }
}

module.exports = new PackService();
