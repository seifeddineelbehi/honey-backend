const reviewService = require("../services/reviewService");
const ErrorResponseDTO = require("../dto/ErrorResponseDTO");

class ReviewController {
  // ========== CREATE & MANAGE REVIEWS ==========

  async createReview(req, res) {
    try {
      const userId = req.user.id;
      const userName =
        req.user.firstName && req.user.lastName
          ? `${req.user.firstName} ${req.user.lastName}`
          : req.user.email;

      const result = await reviewService.createReview(
        userId,
        userName,
        req.validatedData,
        req.processedFiles // Pass processed files from multer/sharp
      );

      return res.status(201).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Create review error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while creating review", 500)
        );
    }
  }

  async createPackReview(req, res) {
    try {
      const userId = req.user.id;
      const userName =
        req.user.firstName && req.user.lastName
          ? `${req.user.firstName} ${req.user.lastName}`
          : req.user.email;

      const result = await reviewService.createPackReview(
        userId,
        userName,
        req.validatedData,
        req.processedFiles
      );

      return res.status(201).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Create pack review error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while creating pack review",
            500
          )
        );
    }
  }

  async updateReview(req, res) {
    try {
      const userId = req.user.id;
      const { reviewId } = req.params;

      // Validate reviewId
      if (!reviewId || reviewId === "null" || reviewId === "undefined") {
        return res
          .status(400)
          .json(new ErrorResponseDTO("Invalid review ID", 400));
      }

      const result = await reviewService.updateReview(
        userId,
        reviewId,
        req.validatedData,
        req.processedFiles // Pass processed files for image update
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Update review error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while updating review", 500)
        );
    }
  }

  async deleteReview(req, res) {
    try {
      const userId = req.user.id;
      const { reviewId } = req.params;

      const result = await reviewService.deleteReview(userId, reviewId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Delete review error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while deleting review", 500)
        );
    }
  }

  // ========== GET REVIEWS ==========

  async getProductReviews(req, res) {
    try {
      const { productId } = req.params;
      const { page = 1, limit = 10, ...filters } = req.query;

      const result = await reviewService.getProductReviews(
        productId,
        parseInt(page),
        parseInt(limit),
        filters
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get product reviews error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching reviews", 500)
        );
    }
  }

  async getPackReviews(req, res) {
    try {
      const { packId } = req.params;
      const { page = 1, limit = 10, ...filters } = req.query;

      const result = await reviewService.getPackReviews(
        packId,
        parseInt(page),
        parseInt(limit),
        filters
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get pack reviews error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while fetching pack reviews",
            500
          )
        );
    }
  }

  async getReviewById(req, res) {
    try {
      const { reviewId } = req.params;
      const userId = req.user ? req.user.id : null;

      const result = await reviewService.getReviewById(reviewId, userId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get review error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching review", 500)
        );
    }
  }

  async getUserReviews(req, res) {
    try {
      const userId = req.user.id;
      const { page = 1, limit = 10 } = req.query;

      const result = await reviewService.getUserReviews(
        userId,
        parseInt(page),
        parseInt(limit)
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get user reviews error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while fetching user reviews",
            500
          )
        );
    }
  }

  // ========== HELPFUL/NOT HELPFUL ==========

  async markReviewAsHelpful(req, res) {
    try {
      const userId = req.user.id;
      const { reviewId } = req.params;

      const result = await reviewService.markReviewAsHelpful(userId, reviewId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Mark helpful error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while marking review as helpful",
            500
          )
        );
    }
  }

  async markReviewAsNotHelpful(req, res) {
    try {
      const userId = req.user.id;
      const { reviewId } = req.params;

      const result = await reviewService.markReviewAsNotHelpful(
        userId,
        reviewId
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Mark not helpful error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while marking review as not helpful",
            500
          )
        );
    }
  }

  // ========== FLAG/REPORT REVIEW ==========

  async flagReview(req, res) {
    try {
      const userId = req.user.id;
      const userName =
        req.user.firstName && req.user.lastName
          ? `${req.user.firstName} ${req.user.lastName}`
          : req.user.email;
      const { reviewId } = req.params;

      const result = await reviewService.flagReview(
        userId,
        userName,
        reviewId,
        req.validatedData
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Flag review error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while flagging review", 500)
        );
    }
  }

  // ========== STATISTICS ==========

  async getReviewStats(req, res) {
    try {
      const { productId, packId } = req.params;

      // Determine which type of stats to get
      const id = productId || packId;
      const type = productId ? "product" : "pack";

      const result = await reviewService.getReviewStats(id, type);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get review stats error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while fetching review statistics",
            500
          )
        );
    }
  }
}

module.exports = new ReviewController();
