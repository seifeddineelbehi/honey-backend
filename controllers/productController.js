const productService = require("../services/productService");
const ErrorResponseDTO = require("../dto/ErrorResponseDTO");

class ProductController {
  // ========== GET PRODUCTS ==========

  async getAllProducts(req, res) {
    try {
      const {
        page = 1,
        limit = 12,
        sort = "-createdAt",
        ...filters
      } = req.query;

      const result = await productService.getAllProducts(
        filters,
        parseInt(page),
        parseInt(limit),
        sort
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get all products error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching products", 500)
        );
    }
  }

  async getProductBySlug(req, res) {
    try {
      const { slug } = req.params;
      const result = await productService.getProductBySlug(slug);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get product by slug error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching product", 500)
        );
    }
  }

  async getProductById(req, res) {
    try {
      const { productId } = req.params;
      const result = await productService.getProductById(productId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get product by ID error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching product", 500)
        );
    }
  }

  async getBestSellers(req, res) {
    try {
      const { limit = 4 } = req.query;
      const result = await productService.getBestSellers(parseInt(limit));

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get best sellers error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while fetching best sellers",
            500
          )
        );
    }
  }

  async getFeaturedProduct(req, res) {
    try {
      const result = await productService.getFeaturedProduct();

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get featured product error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while fetching featured product",
            500
          )
        );
    }
  }

  async getHeroProducts(req, res) {
    try {
      const { limit = 3 } = req.query;
      const result = await productService.getHeroProducts(parseInt(limit));

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get hero products error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while fetching hero products",
            500
          )
        );
    }
  }

  // ========== NEW METHODS FOR HONEY PRODUCTS ==========

  async getOrganicProducts(req, res) {
    try {
      const { page = 1, limit = 12, sort = "-createdAt" } = req.query;
      const result = await productService.getOrganicProducts(
        parseInt(page),
        parseInt(limit),
        sort
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get organic products error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while fetching organic products",
            500
          )
        );
    }
  }

  async getProductsByNectarSource(req, res) {
    try {
      const { nectarSource } = req.params;
      const { page = 1, limit = 12 } = req.query;

      const result = await productService.getProductsByNectarSource(
        nectarSource,
        parseInt(page),
        parseInt(limit)
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get products by nectar source error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching products", 500)
        );
    }
  }

  async getProductsBySubcategories(req, res) {
    try {
      const {
        subcategoryIds,
        page = 1,
        limit = 12,
        sort = "-createdAt",
      } = req.query;

      if (!subcategoryIds) {
        return res
          .status(400)
          .json(
            new ErrorResponseDTO(
              "subcategoryIds query parameter is required",
              400
            )
          );
      }

      // Parse subcategoryIds (comma-separated string)
      const ids = subcategoryIds.split(",");

      const result = await productService.getProductsBySubcategories(
        ids,
        parseInt(page),
        parseInt(limit),
        sort
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get products by subcategories error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching products", 500)
        );
    }
  }

  // ========== SEARCH & FILTERS ==========

  async searchProducts(req, res) {
    try {
      const { q, page = 1, limit = 12 } = req.query;

      if (!q || q.trim() === "") {
        return res
          .status(400)
          .json(new ErrorResponseDTO("Search term is required", 400));
      }

      const result = await productService.searchProducts(
        q.trim(),
        parseInt(page),
        parseInt(limit)
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Search products error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while searching products",
            500
          )
        );
    }
  }

  async getProductsBySubcategory(req, res) {
    try {
      const { subcategoryId } = req.params;
      const { page = 1, limit = 12, sort = "-createdAt" } = req.query;

      const result = await productService.getProductsBySubcategory(
        subcategoryId,
        parseInt(page),
        parseInt(limit),
        sort
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get products by subcategory error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching products", 500)
        );
    }
  }

  async getRelatedProducts(req, res) {
    try {
      const { productId } = req.params;
      const { limit = 4 } = req.query;

      const result = await productService.getRelatedProducts(
        productId,
        parseInt(limit)
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get related products error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while fetching related products",
            500
          )
        );
    }
  }

  // ========== STOCK CHECK ==========

  async checkStock(req, res) {
    try {
      const { productId } = req.params;
      const { quantity = 1 } = req.query;

      const result = await productService.checkStock(
        productId,
        parseInt(quantity)
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Check stock error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while checking stock", 500)
        );
    }
  }

  // ========== STATISTICS ==========

  async getProductStats(req, res) {
    try {
      const { productId } = req.params;
      const result = await productService.getProductStats(productId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get product stats error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while fetching product statistics",
            500
          )
        );
    }
  }
}

module.exports = new ProductController();
