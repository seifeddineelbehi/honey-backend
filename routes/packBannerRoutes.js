// routes/packBannerRoutes.js
const express = require("express");
const router = express.Router();
const packBannerController = require("../controllers/packBannerController");
const {
  uploadSingle,
  resizeImages,
  handleUploadError,
} = require("../middleware/upload");
const {
  authenticateAdmin,
  requireSuperAdmin,
  checkPermission,
} = require("../middleware/adminAuthMiddleware");
// Get pack banner by page
router.get("/:page", packBannerController.getPackBannerByPage);

// Create or update pack banner (requires admin auth - add your auth middleware)
router.post(
  "/:page",
  authenticateAdmin,
  uploadSingle,
  resizeImages,
  handleUploadError,
  packBannerController.createOrUpdatePackBanner
);

// Delete pack banner (requires admin auth - add your auth middleware)
router.delete(
  "/:page",
  authenticateAdmin,
  packBannerController.deletePackBanner
);

module.exports = router;
