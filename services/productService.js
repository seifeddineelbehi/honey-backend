const Product = require("../models/ProductModel");
const ErrorResponseDTO = require("../dto/ErrorResponseDTO");
const {
  ProductListResponseDTO,
  ProductResponseDTO,
} = require("../dto/ProductDTOs");
const {
  addPresignedUrlsToProduct,
  addPresignedUrlsToProducts,
} = require("../middleware/upload");

class ProductService {
  // ========== GET PRODUCTS ==========

  async getAllProducts(
    filters = {},
    page = 1,
    limit = 12,
    sort = "-createdAt"
  ) {
    const query = { status: true };

    // Filter by subcategories (match any)
    if (filters.subcategory) {
      query.subcategories = filters.subcategory;
    }

    // Filter by multiple subcategories
    if (filters.subcategories && filters.subcategories.length > 0) {
      query.subcategories = { $in: filters.subcategories };
    }

    // Filter by tags
    if (filters.tags && filters.tags.length > 0) {
      query.tags = { $in: filters.tags };
    }

    // Filter by price range
    if (filters.minPrice || filters.maxPrice) {
      query.price = {};

      if (filters.minPrice) {
        query.price.$gte = parseFloat(filters.minPrice);
      }

      if (filters.maxPrice) {
        query.price.$lte = parseFloat(filters.maxPrice);
      }
    }

    // Filter by rating
    if (filters.minRating) {
      query.$expr = {
        $gte: [
          { $divide: ["$rating_sum", "$reviews_published"] },
          parseFloat(filters.minRating),
        ],
      };
    }

    // Filter by stock status
    if (filters.inStock === "true") {
      query.stock_status = "in_stock";
    }

    // Filter by featured/best seller/organic/raw
    if (filters.isFeatured === "true") {
      query.is_featured = true;
    }

    if (filters.isBestSeller === "true") {
      query.is_best_seller = true;
    }

    if (filters.isOrganic === "true") {
      query.is_organic = true;
    }

    if (filters.isRaw === "true") {
      query.is_raw = true;
    }

    // Filter by nectar source
    if (filters.nectarSource) {
      query["honey_attributes.nectar_source"] = {
        $regex: filters.nectarSource,
        $options: "i",
      };
    }

    // Filter by origin country
    if (filters.originCountry) {
      query.origin_country = {
        $regex: filters.originCountry,
        $options: "i",
      };
    }

    // Search by title
    if (filters.search) {
      query.$or = [
        { title: { $regex: filters.search, $options: "i" } },
        { subtitle: { $regex: filters.search, $options: "i" } },
        {
          "honey_attributes.nectar_source": {
            $regex: filters.search,
            $options: "i",
          },
        },
      ];
    }

    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      Product.find(query)
        .populate("subcategories", "titre slug")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(query),
    ]);

    // Generate presigned URLs for all products
    const productsWithUrls = await addPresignedUrlsToProducts(products);

    return new ProductListResponseDTO(productsWithUrls, total, page, limit);
  }

  async getProductBySlug(slug) {
    const product = await Product.findOne({
      slug: slug,
      status: true,
    })
      .populate("subcategories", "titre slug")
      .populate({
        path: "related_products",
        select:
          "title slug subtitle price sale_price volume imgs stock_status honey_attributes",
        match: { status: true },
        options: { limit: 4 },
      })
      .lean();

    if (!product) {
      throw new ErrorResponseDTO("Product not found", 404);
    }

    // Generate presigned URLs for the product
    const productWithUrls = await addPresignedUrlsToProduct(product);

    return new ProductResponseDTO(productWithUrls);
  }

  async getProductById(productId) {
    const product = await Product.findById(productId)
      .populate("subcategories", "titre slug")
      .populate({
        path: "related_products",
        select:
          "title slug subtitle price sale_price volume imgs stock_status honey_attributes",
        match: { status: true },
        options: { limit: 4 },
      })
      .lean();

    if (!product) {
      throw new ErrorResponseDTO("Product not found", 404);
    }

    // Generate presigned URLs for the product
    const productWithUrls = await addPresignedUrlsToProduct(product);

    return new ProductResponseDTO(productWithUrls);
  }

  async getBestSellers(limit = 4) {
    const products = await Product.findBestSellers(limit);

    // Generate presigned URLs for all products
    const productsWithUrls = await addPresignedUrlsToProducts(products);

    return {
      success: true,
      data: productsWithUrls,
    };
  }

  async getFeaturedProduct() {
    const product = await Product.findFeatured();

    if (!product) {
      throw new ErrorResponseDTO("No featured product found", 404);
    }

    // Generate presigned URLs for the product
    const productWithUrls = await addPresignedUrlsToProduct(product);

    return new ProductResponseDTO(productWithUrls);
  }

  async getHeroProducts(limit = 3) {
    const products = await Product.find({ is_heroProduct: true, status: true })
      .select(
        "title slug subtitle short_description price sale_price volume imgs honey_attributes"
      )
      .limit(limit)
      .lean();

    // Generate presigned URLs for all products
    const productsWithUrls = await addPresignedUrlsToProducts(products);

    return {
      success: true,
      data: productsWithUrls,
    };
  }

  // ========== SEARCH & FILTERS ==========

  async searchProducts(searchTerm, page = 1, limit = 12) {
    const query = {
      status: true,
      $or: [
        { title: { $regex: searchTerm, $options: "i" } },
        { subtitle: { $regex: searchTerm, $options: "i" } },
        { short_description: { $regex: searchTerm, $options: "i" } },
        {
          "honey_attributes.nectar_source": {
            $regex: searchTerm,
            $options: "i",
          },
        },
        { tags: { $in: [new RegExp(searchTerm, "i")] } },
      ],
    };

    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      Product.find(query)
        .populate("subcategories", "titre slug")
        .sort({ reviews_published: -1, orders_count: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(query),
    ]);

    // Generate presigned URLs for all products
    const productsWithUrls = await addPresignedUrlsToProducts(products);

    return new ProductListResponseDTO(productsWithUrls, total, page, limit);
  }

  async getProductsBySubcategory(
    subcategoryId,
    page = 1,
    limit = 12,
    sort = "-createdAt"
  ) {
    const query = {
      subcategories: subcategoryId, // Changed to match array field
      status: true,
    };

    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      Product.find(query)
        .populate("subcategories", "titre slug")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(query),
    ]);

    // Generate presigned URLs for all products
    const productsWithUrls = await addPresignedUrlsToProducts(products);

    return new ProductListResponseDTO(productsWithUrls, total, page, limit);
  }

  // New method: Get products by multiple subcategories
  async getProductsBySubcategories(
    subcategoryIds,
    page = 1,
    limit = 12,
    sort = "-createdAt"
  ) {
    const query = {
      subcategories: { $in: subcategoryIds },
      status: true,
    };

    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      Product.find(query)
        .populate("subcategories", "titre slug")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(query),
    ]);

    // Generate presigned URLs for all products
    const productsWithUrls = await addPresignedUrlsToProducts(products);

    return new ProductListResponseDTO(productsWithUrls, total, page, limit);
  }

  // New method: Get organic products
  async getOrganicProducts(page = 1, limit = 12, sort = "-createdAt") {
    const query = {
      is_organic: true,
      status: true,
    };

    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      Product.find(query)
        .populate("subcategories", "titre slug")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(query),
    ]);

    const productsWithUrls = await addPresignedUrlsToProducts(products);

    return new ProductListResponseDTO(productsWithUrls, total, page, limit);
  }

  // New method: Get products by nectar source
  async getProductsByNectarSource(nectarSource, page = 1, limit = 12) {
    const products = await Product.findByNectarSource(nectarSource, {
      limit: limit,
      sort: { createdAt: -1 },
    });

    const total = await Product.countDocuments({
      "honey_attributes.nectar_source": new RegExp(nectarSource, "i"),
      status: true,
    });

    const productsWithUrls = await addPresignedUrlsToProducts(products);

    return new ProductListResponseDTO(productsWithUrls, total, page, limit);
  }

  async getRelatedProducts(productId, limit = 4) {
    const product = await Product.findById(productId);

    if (!product) {
      throw new ErrorResponseDTO("Product not found", 404);
    }

    // Find products in the same subcategories or with similar tags
    const relatedProducts = await Product.find({
      _id: { $ne: productId },
      status: true,
      $or: [
        { subcategories: { $in: product.subcategories } },
        { tags: { $in: product.tags } },
        {
          "honey_attributes.nectar_source":
            product.honey_attributes.nectar_source,
        },
      ],
    })
      .select(
        "title slug subtitle price sale_price volume imgs stock_status honey_attributes"
      )
      .limit(limit)
      .lean();

    // Generate presigned URLs for all products
    const productsWithUrls = await addPresignedUrlsToProducts(relatedProducts);

    return {
      success: true,
      data: productsWithUrls,
    };
  }

  // ========== STOCK CHECK ==========

  async checkStock(productId, quantity = 1) {
    const product = await Product.findById(productId);

    if (!product) {
      throw new ErrorResponseDTO("Product not found", 404);
    }

    if (!product.status) {
      throw new ErrorResponseDTO("Product is not available", 400);
    }

    if (product.quantity < quantity) {
      throw new ErrorResponseDTO(
        `Insufficient stock. Only ${product.quantity} items available`,
        400
      );
    }

    return {
      success: true,
      available: true,
      quantity: product.quantity,
    };
  }

  // ========== STATISTICS ==========

  async getProductStats(productId) {
    const product = await Product.findById(productId);

    if (!product) {
      throw new ErrorResponseDTO("Product not found", 404);
    }

    return {
      success: true,
      stats: {
        quantity: product.quantity,
        price: product.price,
        salePrice: product.sale_price,
        currentPrice: product.getCurrentPrice(),
        isOnSale: product.isOnSale(),
        discountPercentage: product.getDiscountPercentage(),
        inStock: product.isInStock(),
        ordersCount: product.orders_count,
        orderAmount: product.order_amount,
        reviewsCount: product.reviews_count,
        reviewsPublished: product.reviews_published,
        averageRating: product.averageRating,
      },
    };
  }
}

module.exports = new ProductService();
