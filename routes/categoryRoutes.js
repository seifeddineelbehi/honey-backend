/**
 * Category Routes
 * RESTful API routes for category management
 */

const express = require('express');
const router = express.Router();

// Controllers
const {
  createCategory,
  getAllCategories,
  getCategoryById,
  getCategoryBySlug,
  getCategoryProducts,
  updateCategory,
  deleteCategory,
  getCategoryProductsBySlug
} = require('../controllers/CategoryController');

// Middleware
const { 
  authenticateAdmin, 
  requireSuperAdmin, 
  checkPermission 
} = require('../middleware/adminAuthMiddleware');

// Validators
const {
  createCategoryValidator,
  updateCategoryValidator,
  categoryIdValidator,
  categorySlugValidator,
  getCategoriesValidator,
  getCategoryProductsValidator,
  getCategorySlugProductsValidator
} = require('../validators/categoryValidator');

// ==========================================
// PUBLIC ROUTES
// ==========================================

/**
 * @route   GET /api/categories
 * @desc    Get all categories (with optional filters)
 * @access  Public
 */
router.get(
  '/',
  getCategoriesValidator,
  getAllCategories
);

/**
 * @route   GET /api/categories/slug/:slug
 * @desc    Get category by slug
 * @access  Public
 */
router.get(
  '/slug/:slug',
  categorySlugValidator,
  getCategoryBySlug
);

/**
 * @route   GET /api/categories/:id
 * @desc    Get category by ID
 * @access  Public
 */
router.get(
  '/:id',
  categoryIdValidator,
  getCategoryById
);

/**
 * @route   GET /api/categories/:id/products
 * @desc    Get products of a category (with pagination)
 * @access  Public
 */
router.get(
  '/:id/products',
  getCategoryProductsValidator,
  getCategoryProducts
);

router.get(
  '/slug/:slug/products',
  getCategorySlugProductsValidator,
  getCategoryProductsBySlug
);


module.exports = router;