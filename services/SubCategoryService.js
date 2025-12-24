/**
 * SubCategory Service
 * Business logic layer for subcategory operations
 */

const SubCategory = require("../models/SubCategoryModel");
const Category = require("../models/CategoryModel");
const Product = require("../models/ProductModel");
const {
  SubCategoryDTO,
  SubCategoryListDTO,
  SubCategoryWithProductsDTO,
} = require("../dto/SubCategoryDTO");
const { PaginationDTO } = require("../dto/BaseResponseDTO");
const { addPresignedUrlsToProducts } = require("../middleware/upload");
class SubCategoryService {
  /**
   * Get all subcategories with optional filters
   * @param {Object} filters - Query filters
   * @returns {Promise<Object>}
   */
  async getAllSubCategories(filters = {}) {
    const { status, category, limit } = filters;

    // Build filter object
    const queryFilter = {};

    if (status !== undefined) {
      queryFilter.status = status === "true";
    }

    if (category) {
      queryFilter.category = category;
    }

    // Build query
    let query = SubCategory.find(queryFilter)
      .populate("category", "titre slug image_url")
      .sort("order");

    if (limit) {
      query = query.limit(parseInt(limit));
    }

    const subcategories = await query;

    return {
      subcategories: subcategories.map((sub) => new SubCategoryListDTO(sub)),
      count: subcategories.length,
    };
  }

  /**
   * Get subcategories by parent category
   * @param {String} categoryId - Parent category ID
   * @returns {Promise<Object>}
   */
  async getSubCategoriesByCategory(categoryId) {
    // Verify category exists
    const category = await Category.findById(categoryId);

    if (!category) {
      const error = new Error("Catégorie non trouvée");
      error.statusCode = 404;
      throw error;
    }

    const subcategories = await SubCategory.findByCategory(categoryId);

    return {
      category: {
        id: category._id,
        titre: category.titre,
        slug: category.slug,
      },
      subcategories: subcategories.map((sub) => new SubCategoryListDTO(sub)),
      count: subcategories.length,
    };
  }

  /**
   * Get subcategory by ID
   * @param {String} id - SubCategory ID
   * @returns {Promise<SubCategoryDTO>}
   */
  async getSubCategoryById(id) {
    const subcategory = await SubCategory.findById(id).populate(
      "category",
      "titre slug image_url"
    );

    if (!subcategory) {
      const error = new Error("Sous-catégorie non trouvée");
      error.statusCode = 404;
      throw error;
    }

    // Count active products
    const productsCount = await Product.countDocuments({
      subcategory: subcategory._id,
      status: true,
    });

    const subcategoryObj = subcategory.toObject();
    subcategoryObj.products_count = productsCount;

    return new SubCategoryDTO(subcategoryObj);
  }

  /**
   * Get subcategory by slug
   * @param {String} slug - SubCategory slug
   * @returns {Promise<SubCategoryDTO>}
   */
  async getSubCategoryBySlug(slug) {
    const subcategory = await SubCategory.findOne({
      slug: slug.toLowerCase(),
    }).populate("category", "titre slug image_url");

    if (!subcategory) {
      const error = new Error("Sous-catégorie non trouvée");
      error.statusCode = 404;
      throw error;
    }

    // Count active products
    const productsCount = await Product.countDocuments({
      subcategory: subcategory._id,
      status: true,
    });

    const subcategoryObj = subcategory.toObject();
    console.log("subcategoryObj.products");
    console.log(subcategoryObj.products);
    subcategoryObj.products_count = productsCount;

    return new SubCategoryDTO(subcategoryObj);
  }

  /**
   * Get products of a subcategory with pagination
   * @param {String} id - SubCategory ID
   * @param {Object} options - Query options
   * @returns {Promise<SubCategoryWithProductsDTO>}
   */
  async getSubCategoryProducts(id, options = {}) {
    const { page = 1, limit = 12, sort = "-createdAt" } = options;

    // Verify subcategory exists
    const subcategory = await SubCategory.findById(id).populate(
      "category",
      "titre slug"
    );

    if (!subcategory) {
      const error = new Error("Sous-catégorie non trouvée");
      error.statusCode = 404;
      throw error;
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get products
    const products = await Product.find({
      subcategory: id,
      status: true,
    })
      .select("title slug subtitle images price sale_price stock_status")
      .populate("subcategory.category", "titre slug")
      .sort(sort)
      .limit(parseInt(limit))
      .skip(skip);

    // Count total
    const total = await Product.countDocuments({
      subcategory: id,
      status: true,
    });

    const pagination = new PaginationDTO(page, limit, total);

    return new SubCategoryWithProductsDTO(subcategory, products, pagination);
  }

  async getSubCategoryProductsBySlug(slug, options = {}) {
    const { page = 1, limit = 12, sort = "-createdAt" } = options;

    // Verify subcategory exists
    const subcategory = await SubCategory.findOne({ slug: slug }).populate(
      "category",
      "titre slug"
    );

    if (!subcategory) {
      const error = new Error("Sous-catégorie non trouvée");
      error.statusCode = 404;
      throw error;
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get products
    const products = await Product.find({
      subcategory: subcategory._id,
      status: true,
    })
      .select("title slug subtitle variants")
      .populate("subcategory.category", "titre slug")
      .sort(sort)
      .limit(parseInt(limit))
      .skip(skip);

    const transformedProducts = products.map((product) => ({
      id: product._id,
      title: product.title,
      subtitle: product.subtitle || "",
      slug: product.slug,
      created_at: product.createdAt,
      variants: product.variants.map((variant) => ({
        id: variant._id,
        ...(variant.toObject ? variant.toObject() : variant),
      })),
    }));

    // Count total
    const total = await Product.countDocuments({
      subcategory: subcategory._id,
      status: true,
    });

    const pagination = new PaginationDTO(page, limit, total);
    const productsWithUrls = await addPresignedUrlsToProducts(
      transformedProducts
    );
    return new SubCategoryWithProductsDTO(
      subcategory,
      productsWithUrls,
      pagination
    );
  }

  /**
   * Check if subcategory exists
   * @param {String} id - SubCategory ID
   * @returns {Promise<Boolean>}
   */
  async subCategoryExists(id) {
    const subcategory = await SubCategory.findById(id);
    return !!subcategory;
  }

  /**
   * Get active subcategories only
   * @param {String} categoryId - Optional category filter
   * @returns {Promise<Array<SubCategoryListDTO>>}
   */
  async getActiveSubCategories(categoryId = null) {
    let query = SubCategory.find({ status: true })
      .populate("category", "titre slug image_url")
      .sort("order");

    if (categoryId) {
      query = query.where("category").equals(categoryId);
    }

    const subcategories = await query;
    return subcategories.map((sub) => new SubCategoryListDTO(sub));
  }
}

module.exports = new SubCategoryService();
