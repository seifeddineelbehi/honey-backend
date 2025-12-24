/**
 * SubCategory Routes
 * RESTful API routes for subcategory management
 */

const express = require('express');
const router = express.Router();

// Controllers
const {
  createSubCategory,
  getAllSubCategories,
  getSubCategoriesByCategory,
  getSubCategoryById,
  getSubCategoryBySlug,
  getSubCategoryProducts,
  updateSubCategory,
  deleteSubCategory,
  getSubCategoryProductsBySlug
} = require('../controllers/SubCategoryController');

// Middleware
const { 
  authenticateAdmin, 
  requireSuperAdmin, 
  checkPermission 
} = require('../middleware/adminAuthMiddleware');

// Validators
const {
  createSubCategoryValidator,
  updateSubCategoryValidator,
  subCategoryIdValidator,
  subCategorySlugValidator,
  getSubCategoriesValidator,
  getSubCategoriesByCategoryValidator,
  getSubCategoryProductsValidator,
  getSubCategorySlugProductsValidator
} = require('../validators/subCategoryValidator');

// ==========================================
// PUBLIC ROUTES
// ==========================================

/**
 * @route   GET /api/subcategories
 * @desc    Get all subcategories (with optional filters)
 * @access  Public
 */
router.get(
  '/',
  getSubCategoriesValidator,
  getAllSubCategories
);

/**
 * @route   GET /api/subcategories/slug/:slug
 * @desc    Get subcategory by slug
 * @access  Public
 */
router.get(
  '/slug/:slug',
  subCategorySlugValidator,
  getSubCategoryBySlug
);

/**
 * @route   GET /api/subcategories/:id
 * @desc    Get subcategory by ID
 * @access  Public
 */
router.get(
  '/:id',
  subCategoryIdValidator,
  getSubCategoryById
);

/**
 * @route   GET /api/subcategories/:id/products
 * @desc    Get products of a subcategory (with pagination)
 * @access  Public
 */
router.get(
  '/:id/products',
  getSubCategoryProductsValidator,
  getSubCategoryProducts
);

router.get(
  '/slug/:slug/products',
  getSubCategorySlugProductsValidator,
  getSubCategoryProductsBySlug
);


module.exports = router;