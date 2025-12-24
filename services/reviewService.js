const Review = require("../models/ReviewModel");
const Product = require("../models/ProductModel");
const Pack = require("../models/PackModel");
const ErrorResponseDTO = require("../dto/ErrorResponseDTO");
const {
  ReviewListResponseDTO,
  ReviewResponseDTO,
  ReviewStatsDTO,
} = require("../dto/ReviewDTOs");
const { deleteImages, getPresignedUrl } = require("../middleware/upload");

class ReviewService {
  // ========== CREATE & MANAGE REVIEWS ==========

  async createReview(userId, userName, reviewData, processedFiles) {
    try {
      // Check if product exists
      const product = await Product.findById(reviewData.productId);

      if (!product) {
        throw new ErrorResponseDTO("Product not found", 404);
      }

      if (!product.status) {
        throw new ErrorResponseDTO("Cannot review inactive product", 400);
      }

      // Check if user already reviewed this product
      const existingReview = await Review.findOne({
        user: userId,
        product: reviewData.productId,
      });

      if (existingReview) {
        throw new ErrorResponseDTO(
          "You have already reviewed this product",
          400
        );
      }

      // Handle image if uploaded
      let imageData = null;
      if (processedFiles && processedFiles.length > 0) {
        const uploadedFile = processedFiles[0];
        imageData = {
          url: uploadedFile.url,
          alt: reviewData.imageAlt || "Image de l'avis",
        };
      }

      // Create review
      const review = new Review({
        product: reviewData.productId,
        reviewType: "product",
        user: userId,
        userName: userName,
        rating: reviewData.rating,
        comment: reviewData.comment,
        image: imageData,
        isVerifiedPurchase: reviewData.isVerifiedPurchase || false,
      });

      await review.save();

      // Update product review stats
      await product.updateReviewStats();

      return new ReviewResponseDTO(review);
    } catch (error) {
      // Clean up uploaded image on error
      if (processedFiles && processedFiles.length > 0) {
        const imageUrls = processedFiles.map((f) => f.url);
        await deleteImages(imageUrls);
      }

      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Create review error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while creating review",
        500
      );
    }
  }

  async createPackReview(userId, userName, reviewData, processedFiles) {
    try {
      // Check if pack exists
      const pack = await Pack.findById(reviewData.packId);

      if (!pack) {
        throw new ErrorResponseDTO("Pack not found", 404);
      }

      if (!pack.status) {
        throw new ErrorResponseDTO("Cannot review inactive pack", 400);
      }

      // Check if user already reviewed this pack
      const existingReview = await Review.findOne({
        user: userId,
        pack: reviewData.packId,
      });

      if (existingReview) {
        throw new ErrorResponseDTO("You have already reviewed this pack", 400);
      }

      // Handle image if uploaded
      let imageData = null;
      if (processedFiles && processedFiles.length > 0) {
        const uploadedFile = processedFiles[0];
        imageData = {
          url: uploadedFile.url,
          alt: reviewData.imageAlt || "Image de l'avis",
        };
      }

      // Create review
      const review = new Review({
        pack: reviewData.packId,
        reviewType: "pack",
        user: userId,
        userName: userName,
        rating: reviewData.rating,
        comment: reviewData.comment,
        image: imageData,
        isVerifiedPurchase: reviewData.isVerifiedPurchase || false,
      });

      await review.save();

      return new ReviewResponseDTO(review);
    } catch (error) {
      // Clean up uploaded image on error
      if (processedFiles && processedFiles.length > 0) {
        const imageUrls = processedFiles.map((f) => f.url);
        await deleteImages(imageUrls);
      }

      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Create pack review error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while creating pack review",
        500
      );
    }
  }

  async updateReview(userId, reviewId, updateData, processedFiles) {
    try {
      // Validate reviewId before querying
      if (!reviewId || reviewId === "null" || reviewId === "undefined") {
        throw new ErrorResponseDTO("Invalid review ID", 400);
      }

      const review = await Review.findById(reviewId);

      if (!review) {
        throw new ErrorResponseDTO("Review not found", 404);
      }

      // Check if user owns the review
      if (review.user.toString() !== userId) {
        throw new ErrorResponseDTO("You can only update your own reviews", 403);
      }

      // Can only update if pending or published
      if (review.status !== "pending" && review.status !== "published") {
        throw new ErrorResponseDTO("Cannot update this review", 400);
      }

      // Store old image URL for deletion if being replaced
      const oldImageUrl = review.image?.url;

      // Update allowed fields
      if (updateData.rating !== undefined) review.rating = updateData.rating;
      if (updateData.comment !== undefined) review.comment = updateData.comment;

      // Handle image update
      if (processedFiles && processedFiles.length > 0) {
        const uploadedFile = processedFiles[0];
        review.image = {
          url: uploadedFile.url,
          alt: updateData.imageAlt || review.image?.alt || "Image de l'avis",
        };

        // Delete old image if it exists
        if (oldImageUrl) {
          await deleteImages([oldImageUrl]);
        }
      } else if (updateData.removeImage === "true") {
        // Allow explicit image removal
        if (oldImageUrl) {
          await deleteImages([oldImageUrl]);
        }
        review.image = null;
      }

      // Reset status to pending if modified
      review.status = "pending";

      await review.save();

      // Update product stats
      const product = await Product.findById(review.product);
      if (product) {
        await product.updateReviewStats();
      }

      return new ReviewResponseDTO(review);
    } catch (error) {
      // Clean up uploaded image on error
      if (processedFiles && processedFiles.length > 0) {
        const imageUrls = processedFiles.map((f) => f.url);
        await deleteImages(imageUrls);
      }

      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Update review error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while updating review",
        500
      );
    }
  }

  async deleteReview(userId, reviewId) {
    try {
      const review = await Review.findById(reviewId);

      if (!review) {
        throw new ErrorResponseDTO("Review not found", 404);
      }

      // Check if user owns the review
      if (review.user.toString() !== userId) {
        throw new ErrorResponseDTO("You can only delete your own reviews", 403);
      }

      const productId = review.product;

      // Delete review image if exists
      if (review.image?.url) {
        await deleteImages([review.image.url]);
      }

      await review.deleteOne();

      // Update product stats
      const product = await Product.findById(productId);
      if (product) {
        await product.updateReviewStats();
      }

      return {
        success: true,
        message: "Review deleted successfully",
      };
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Delete review error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while deleting review",
        500
      );
    }
  }

  // ========== GET REVIEWS ==========

  async getProductReviews(productId, page = 1, limit = 10, filters = {}) {
    try {
      const query = {
        product: productId,
        status: "published",
        reviewType: "product",
      };

      // Filter by rating
      if (filters.rating) {
        query.rating = parseInt(filters.rating);
      }

      // Filter by verified purchase
      if (filters.verifiedOnly === "true") {
        query.isVerifiedPurchase = true;
      }

      // Sort options
      let sort = { createdAt: -1 }; // Default: newest first

      if (filters.sort === "helpful") {
        sort = { helpful: -1 };
      } else if (filters.sort === "rating_high") {
        sort = { rating: -1 };
      } else if (filters.sort === "rating_low") {
        sort = { rating: 1 };
      }

      const skip = (page - 1) * limit;

      const [reviews, total, stats] = await Promise.all([
        Review.find(query).sort(sort).skip(skip).limit(limit).lean(),
        Review.countDocuments(query),
        Review.getProductStats(productId),
      ]);

      // Add presigned URLs to review images
      const reviewsWithUrls = await this._addPresignedUrlsToReviews(reviews);

      return new ReviewListResponseDTO(
        reviewsWithUrls,
        total,
        page,
        limit,
        new ReviewStatsDTO(stats)
      );
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Get product reviews error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while fetching reviews",
        500
      );
    }
  }

  async getPackReviews(packId, page = 1, limit = 10, filters = {}) {
    try {
      const query = {
        pack: packId,
        status: "published",
        reviewType: "pack",
      };

      // Filter by rating
      if (filters.rating) {
        query.rating = parseInt(filters.rating);
      }

      // Filter by verified purchase
      if (filters.verifiedOnly === "true") {
        query.isVerifiedPurchase = true;
      }

      // Sort options
      let sort = { createdAt: -1 }; // Default: newest first

      if (filters.sort === "helpful") {
        sort = { helpful: -1 };
      } else if (filters.sort === "rating_high") {
        sort = { rating: -1 };
      } else if (filters.sort === "rating_low") {
        sort = { rating: 1 };
      }

      const skip = (page - 1) * limit;

      const [reviews, total, stats] = await Promise.all([
        Review.find(query).sort(sort).skip(skip).limit(limit).lean(),
        Review.countDocuments(query),
        Review.getPackStats(packId),
      ]);
      console.log("Review stats:", reviews);
      // Add presigned URLs to review images
      const reviewsWithUrls = await this._addPresignedUrlsToReviews(reviews);

      return new ReviewListResponseDTO(
        reviewsWithUrls,
        total,
        page,
        limit,
        new ReviewStatsDTO(stats)
      );
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Get pack reviews error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while fetching pack reviews",
        500
      );
    }
  }

  async getReviewById(reviewId, userId = null) {
    try {
      const review = await Review.findById(reviewId);

      if (!review) {
        throw new ErrorResponseDTO("Review not found", 404);
      }

      // Check user's helpful status
      let userHelpfulStatus = null;
      if (userId) {
        if (review.helpfulBy.includes(userId)) {
          userHelpfulStatus = "helpful";
        } else if (review.notHelpfulBy.includes(userId)) {
          userHelpfulStatus = "not_helpful";
        }
      }

      // Add presigned URL to review image
      const reviewObj = review.toObject ? review.toObject() : { ...review };
      if (reviewObj.image && reviewObj.image.url) {
        reviewObj.image.url = await getPresignedUrl(reviewObj.image.url);
      }

      return new ReviewResponseDTO(reviewObj, userHelpfulStatus);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Get review error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while fetching review",
        500
      );
    }
  }

  // UPDATED: Removed 'variants' from populate
  async getUserReviews(userId, page = 1, limit = 10) {
    try {
      const query = { user: userId };
      const skip = (page - 1) * limit;

      const [reviews, total] = await Promise.all([
        Review.find(query)
          .populate("product", "title slug volume sku imgs") // ❌ REMOVED: variants
          .populate("pack", "titre slug image_url")
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Review.countDocuments(query),
      ]);

      // Add presigned URLs to review images
      const reviewsWithUrls = await this._addPresignedUrlsToReviews(reviews);

      return new ReviewListResponseDTO(reviewsWithUrls, total, page, limit);
    } catch (error) {
      console.error("Get user reviews error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while fetching user reviews",
        500
      );
    }
  }

  // ========== HELPFUL/NOT HELPFUL ==========

  async markReviewAsHelpful(userId, reviewId) {
    try {
      const review = await Review.findById(reviewId);

      if (!review) {
        throw new ErrorResponseDTO("Review not found", 404);
      }

      if (review.status !== "published") {
        throw new ErrorResponseDTO(
          "Cannot mark unpublished review as helpful",
          400
        );
      }

      await review.markAsHelpful(userId);

      return {
        success: true,
        message: "Review marked as helpful",
        helpful: review.helpful,
        notHelpful: review.notHelpful,
      };
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Mark helpful error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while marking review as helpful",
        500
      );
    }
  }

  async markReviewAsNotHelpful(userId, reviewId) {
    try {
      const review = await Review.findById(reviewId);

      if (!review) {
        throw new ErrorResponseDTO("Review not found", 404);
      }

      if (review.status !== "published") {
        throw new ErrorResponseDTO(
          "Cannot mark unpublished review as not helpful",
          400
        );
      }

      await review.markAsNotHelpful(userId);

      return {
        success: true,
        message: "Review marked as not helpful",
        helpful: review.helpful,
        notHelpful: review.notHelpful,
      };
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Mark not helpful error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while marking review as not helpful",
        500
      );
    }
  }

  // ========== FLAG/REPORT REVIEW ==========

  async flagReview(userId, userName, reviewId, flagData) {
    try {
      // Need to explicitly select flags.reports since it's marked as select: false
      const review = await Review.findById(reviewId).select("+flags.reports");

      if (!review) {
        throw new ErrorResponseDTO("Review not found", 404);
      }

      if (review.status !== "published") {
        throw new ErrorResponseDTO("Cannot flag unpublished review", 400);
      }

      // Check if user already flagged
      const alreadyFlagged = review.flags.reports.some(
        (report) => report.reportedBy.toString() === userId
      );

      if (alreadyFlagged) {
        throw new ErrorResponseDTO("You have already flagged this review", 400);
      }

      await review.addFlag({
        reportedBy: userId,
        reportedByName: userName,
        reason: flagData.reason,
        details: flagData.details || null,
      });

      return {
        success: true,
        message: "Review flagged successfully",
        flagCount: review.flags.count,
      };
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Flag review error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while flagging review",
        500
      );
    }
  }

  // ========== STATISTICS ==========

  async getReviewStats(id, type = "product") {
    try {
      let stats;
      if (type === "pack") {
        stats = await Review.getPackStats(id);
      } else {
        stats = await Review.getProductStats(id);
      }

      return {
        success: true,
        data: new ReviewStatsDTO(stats),
      };
    } catch (error) {
      console.error("Get review stats error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while fetching review statistics",
        500
      );
    }
  }

  // ========== HELPER METHODS ==========

  /**
   * Add presigned URLs to review images
   */
  async _addPresignedUrlsToReviews(reviews, expiresIn = 3600) {
    if (!reviews || reviews.length === 0) return reviews;

    return Promise.all(
      reviews.map(async (review) => {
        if (review.image && review.image.url) {
          const presignedUrl = await getPresignedUrl(
            review.image.url,
            expiresIn
          );
          return {
            ...review,
            image: {
              ...review.image,
              url: presignedUrl,
            },
          };
        }
        return review;
      })
    );
  }
}

module.exports = new ReviewService();
