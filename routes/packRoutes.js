const express = require("express");
const router = express.Router();
const packController = require("../controllers/packController");
const reviewController = require("../controllers/reviewController");
const passport = require("passport");
const authenticate = passport.authenticate("jwt", { session: false });
const optionalAuth = (req, res, next) => {
  passport.authenticate("jwt", { session: false }, (err, user) => {
    if (user) {
      req.user = user;
    }
    next();
  })(req, res, next);
};
const {
  createReviewValidation,
  updateReviewValidation,
  flagReviewValidation,
} = require("../validators/reviewValidator");
const {
  uploadSingle,
  resizeImages,
  handleUploadError,
} = require("../middleware/upload");

// ========== PACK ROUTES ==========

//Get all packs with filtering and pagination
router.get("/", packController.getAllPacks);

//Search packs
router.get("/search", packController.searchPacks);

//Get popular packs (sorted by orders_count)
router.get("/popular", packController.getPopularPacks);

//Get the current featured pack
router.get("/featured/current", packController.getFeaturedPack);

//Get packs by category
router.get("/category/:categoryId", packController.getPacksByCategory);

//Get packs by type
router.get("/type/:packType", packController.getPacksByType);

//Get a pack by slug
router.get("/slug/:slug", packController.getPackBySlug);

//Get related packs (same category or type)
router.get("/:id/related", packController.getRelatedPacks);

//Get a pack by ID
router.get("/:id", packController.getPackById);

// ========== REVIEW ROUTES (nested under packs) ==========

// GET /packs/:packId/reviews - Get all reviews for a pack
router.get("/:packId/reviews", reviewController.getPackReviews);

// GET /packs/:packId/reviews/stats - Get review statistics for a pack
router.get("/:packId/reviews/stats", reviewController.getReviewStats);

// POST /packs/:packId/reviews - Create a review (requires auth)
router.post(
  "/:packId/reviews",
  authenticate,
  uploadSingle,
  resizeImages,
  createReviewValidation,
  reviewController.createPackReview,
  handleUploadError
);

// GET /packs/:packId/reviews/:reviewId - Get specific review (optional auth for helpful status)
router.get(
  "/:packId/reviews/:reviewId",
  optionalAuth,
  reviewController.getReviewById
);

// PUT /packs/:packId/reviews/:reviewId - Update a review (requires auth)
router.put(
  "/:packId/reviews/:reviewId",
  authenticate,
  uploadSingle,
  resizeImages,
  updateReviewValidation,
  reviewController.updateReview,
  handleUploadError
);

// DELETE /packs/:packId/reviews/:reviewId - Delete a review (requires auth)
router.delete(
  "/:packId/reviews/:reviewId",
  authenticate,
  reviewController.deleteReview
);

// POST /packs/:packId/reviews/:reviewId/helpful - Mark review as helpful (requires auth)
router.post(
  "/:packId/reviews/:reviewId/helpful",
  authenticate,
  reviewController.markReviewAsHelpful
);

// POST /packs/:packId/reviews/:reviewId/not-helpful - Mark review as not helpful (requires auth)
router.post(
  "/:packId/reviews/:reviewId/not-helpful",
  authenticate,
  reviewController.markReviewAsNotHelpful
);

// POST /packs/:packId/reviews/:reviewId/flag - Flag/report a review (requires auth)
router.post(
  "/:packId/reviews/:reviewId/flag",
  authenticate,
  flagReviewValidation,
  reviewController.flagReview
);

module.exports = router;
