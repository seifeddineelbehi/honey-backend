const Category = require('../models/CategoryModel');
const Product = require('../models/ProductModel');
const SubCategory = require('../models/SubCategoryModel');
const {
  CategoryDTO,
  CategoryListDTO,
  CategoryWithProductsDTO
} = require('../dto/CategoryDTO');
const { PaginationDTO } = require('../dto/BaseResponseDTO');
const { 
  addPresignedUrlToCategory, 
  addPresignedUrlToCategories,
  addPresignedUrlsToProducts,
  deleteImages 
} = require('../middleware/upload');

class CategoryService {

  async getAllCategories(filters = {}) {
    const { status, limit } = filters;

    const queryFilter = {};
    if (status !== undefined) {
      queryFilter.status = status === 'true';
    }

    let query = Category.find(queryFilter)
      .populate({
        path: 'subcategories',
        select: 'titre slug',
        options: { sort: { order: 1 } }
      })
      .sort('order')
      .lean();
    
    if (limit) {
      query = query.limit(parseInt(limit));
    }

    const categories = await query;

    // Add presigned URLs
    const categoriesWithUrls = await addPresignedUrlToCategories(categories);

    return {
      categories: categoriesWithUrls.map(cat => new CategoryListDTO(cat)),
      count: categoriesWithUrls.length
    };
  }

  async getCategoryById(id) {
    const category = await Category.findById(id).lean();

    if (!category) {
      const error = new Error('Catégorie non trouvée');
      error.statusCode = 404;
      throw error;
    }

    const subcategories = await SubCategory.find({ 
      category: category._id 
    }).select('_id');
    
    const subcategoryIds = subcategories.map(sub => sub._id);

    const productsCount = await Product.countDocuments({ 
      subcategory: { $in: subcategoryIds },
      status: true 
    });

    // Add presigned URL
    const categoryWithUrl = await addPresignedUrlToCategory(category);
    categoryWithUrl.products_count = productsCount;

    return new CategoryDTO(categoryWithUrl);
  }

  async getCategoryBySlug(slug) {
    const category = await Category.findOne({ slug: slug.toLowerCase() }).lean();

    if (!category) {
      const error = new Error('Catégorie non trouvée');
      error.statusCode = 404;
      throw error;
    }

    const productsCount = await Product.countDocuments({ 
      category: category._id,
      status: true 
    });

    // Add presigned URL
    const categoryWithUrl = await addPresignedUrlToCategory(category);
    categoryWithUrl.products_count = productsCount;

    return new CategoryDTO(categoryWithUrl);
  }

  async getCategoryProducts(id, options = {}) {
    const { page = 1, limit = 12, sort = '-createdAt' } = options;

    const category = await Category.findById(id).lean();
    
    if (!category) {
      const error = new Error('Catégorie non trouvée');
      error.statusCode = 404;
      throw error;
    }

    const subcategories = await SubCategory.find({ 
      category: id 
    }).select('_id');
    
    const subcategoryIds = subcategories.map(sub => sub._id);

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const products = await Product.find({ 
      subcategory: { $in: subcategoryIds },
      status: true 
    })
      .select('title slug subtitle variants stock_status')
      .sort(sort)
      .limit(parseInt(limit))
      .skip(skip)
      .lean();

    const total = await Product.countDocuments({ 
      subcategory: { $in: subcategoryIds },
      status: true 
    });

    // Add presigned URLs to category and products
    const categoryWithUrl = await addPresignedUrlToCategory(category);
    const productsWithUrls = await addPresignedUrlsToProducts(products);

    const pagination = new PaginationDTO(page, limit, total);

    return new CategoryWithProductsDTO(categoryWithUrl, productsWithUrls, pagination);
  }

  async getCategoryProductsBySlug(slug, options = {}) {
    const { page = 1, limit = 12, sort = '-createdAt' } = options;

    const category = await Category.findOne({ slug: slug }).lean();
    
    if (!category) {
      const error = new Error('Catégorie non trouvée');
      error.statusCode = 404;
      throw error;
    }

    const subcategories = await SubCategory.find({ 
      category: category._id 
    }).select('_id');
    
    const subcategoryIds = subcategories.map(sub => sub._id);

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const products = await Product.find({ 
      subcategory: { $in: subcategoryIds },
      status: true 
    })
      .select('title slug subtitle variants stock_status')
      .sort(sort)
      .limit(parseInt(limit))
      .skip(skip)
      .lean();

    const total = await Product.countDocuments({ 
      subcategory: { $in: subcategoryIds },
      status: true 
    });

    // Add presigned URLs to category and products
    const categoryWithUrl = await addPresignedUrlToCategory(category);
    const productsWithUrls = await addPresignedUrlsToProducts(products);

    const pagination = new PaginationDTO(page, limit, total);

    return new CategoryWithProductsDTO(categoryWithUrl, productsWithUrls, pagination);
  }

  async getActiveCategories() {
    const categories = await Category.findActive().lean();
    
    // Add presigned URLs
    const categoriesWithUrls = await addPresignedUrlToCategories(categories);
    
    return categoriesWithUrls.map(cat => new CategoryListDTO(cat));
  }

  async categoryExists(id) {
    const category = await Category.findById(id);
    return !!category;
  }
}

module.exports = new CategoryService();