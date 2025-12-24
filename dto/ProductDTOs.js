class ProductImageDTO {
  constructor(image) {
    this.url = image.url;
    this.alt = image.alt;
    this.isPrimary = image.isPrimary;
  }
}

class HoneyAttributesDTO {
  constructor(attributes) {
    this.nectarSource = attributes.nectar_source;
    this.harvestSeason = attributes.harvest_season;
    this.color = attributes.color;
    this.smell = attributes.smell;
    this.taste = attributes.taste;
    this.consistency = attributes.consistency;
    this.healthBenefits = attributes.health_benefits || [];
  }
}

class ProductListItemDTO {
  constructor(product) {
    this.id = product._id;
    this.title = product.title;
    this.subtitle = product.subtitle;
    this.slug = product.slug;
    this.shortDescription = product.short_description;

    // Honey attributes
    this.honeyAttributes = product.honey_attributes
      ? new HoneyAttributesDTO(product.honey_attributes)
      : null;

    // Product details
    this.volume = product.volume;
    this.sku = product.sku;
    this.price = product.price;
    this.salePrice = product.sale_price;
    this.currentPrice = product.getCurrentPrice
      ? product.getCurrentPrice()
      : product.price;
    this.isOnSale = product.isOnSale ? product.isOnSale() : false;
    this.discountPercentage = product.getDiscountPercentage
      ? product.getDiscountPercentage()
      : 0;

    // Images
    this.images = product.imgs
      ? product.imgs.map((img) => new ProductImageDTO(img))
      : [];
    this.primaryImage =
      this.images.find((img) => img.isPrimary) || this.images[0] || null;

    // Stock & status
    this.quantity = product.quantity;
    this.stockStatus = product.stock_status;
    this.inStock = product.isInStock
      ? product.isInStock()
      : product.quantity > 0;

    // Categories (multiple subcategories)
    this.subcategories = product.subcategories || [];

    // Flags
    this.isFeatured = product.is_featured;
    this.isBestSeller = product.is_best_seller;
    this.isHeroProduct = product.is_heroProduct;
    this.isOrganic = product.is_organic;
    this.isRaw = product.is_raw;

    // Origin & certifications
    this.originCountry = product.origin_country;
    this.originRegion = product.origin_region;
    this.certifications = product.certifications || [];

    // Tags
    this.tags = product.tags || [];

    // Reviews
    this.averageRating = product.averageRating;
    this.reviewsCount = product.reviews_published;
    this.canReview = product.can_review;

    this.createdAt = product.createdAt;
  }
}

class ProductDetailDTO {
  constructor(product) {
    this.id = product._id;
    this.title = product.title;
    this.subtitle = product.subtitle;
    this.slug = product.slug;
    this.shortDescription = product.short_description;
    this.description = product.description;

    // Honey attributes
    this.honeyAttributes = product.honey_attributes
      ? new HoneyAttributesDTO(product.honey_attributes)
      : null;

    // Product details
    this.volume = product.volume;
    this.sku = product.sku;
    this.price = product.price;
    this.salePrice = product.sale_price;
    this.saleStartsAt = product.sale_starts_at;
    this.saleExpiredAt = product.sale_expired_at;
    this.currentPrice = product.getCurrentPrice
      ? product.getCurrentPrice()
      : product.price;
    this.isOnSale = product.isOnSale ? product.isOnSale() : false;
    this.discountPercentage = product.getDiscountPercentage
      ? product.getDiscountPercentage()
      : 0;

    // Images
    this.images = product.imgs
      ? product.imgs.map((img) => new ProductImageDTO(img))
      : [];

    // Stock & status
    this.quantity = product.quantity;
    this.stockStatus = product.stock_status;
    this.inStock = product.isInStock
      ? product.isInStock()
      : product.quantity > 0;
    this.status = product.status;

    // Multiple subcategories
    this.subcategories = product.subcategories || [];

    // Flags
    this.isFeatured = product.is_featured;
    this.isBestSeller = product.is_best_seller;
    this.isHeroProduct = product.is_heroProduct;
    this.isOrganic = product.is_organic;
    this.isRaw = product.is_raw;

    // Origin & certifications
    this.originCountry = product.origin_country;
    this.originRegion = product.origin_region;
    this.certifications = product.certifications || [];

    // Tags & related products
    this.tags = product.tags || [];
    this.relatedProducts = product.related_products || [];

    // Reviews
    this.averageRating = product.averageRating;
    this.reviewsCount = product.reviews_published;
    this.reviewStats = {
      total: product.reviews_count,
      published: product.reviews_published,
      hidden: product.reviews_hidden,
      pending: product.reviews_pending,
    };
    this.canReview = product.can_review;

    // Orders
    this.ordersCount = product.orders_count;
    this.orderAmount = product.order_amount;

    // Created by
    this.createdBy = product.created_by;

    this.createdAt = product.createdAt;
    this.updatedAt = product.updatedAt;
    this.statusChangedAt = product.status_changed_at;
  }
}

class ProductListResponseDTO {
  constructor(products, total, page, limit) {
    this.success = true;
    this.data = products.map((p) => new ProductListItemDTO(p));
    this.pagination = {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
  }
}

class ProductResponseDTO {
  constructor(product) {
    this.success = true;
    this.data = new ProductDetailDTO(product);
  }
}

module.exports = {
  ProductListItemDTO,
  ProductDetailDTO,
  ProductListResponseDTO,
  ProductResponseDTO,
  ProductImageDTO,
  HoneyAttributesDTO,
};
