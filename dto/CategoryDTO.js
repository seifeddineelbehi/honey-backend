/**
 * Category Data Transfer Objects
 * Transform and structure category data for API responses
 */

class CategoryDTO {
  constructor(category) {
    this.id = category._id;
    this.titre = category.titre;
    this.slug = category.slug;
    this.image_url = category.image_url;
    this.description = category.description;
    this.status = category.status;
    this.order = category.order;
    this.products_count = category.products_count || 0;
    this.createdAt = category.createdAt;
    this.updatedAt = category.updatedAt;
  }
}

class CategoryListDTO {
  constructor(category) {
    this.id = category._id;
    this.titre = category.titre;
    this.slug = category.slug;
    this.image_url = category.image_url;
    this.status = category.status;
    this.order = category.order;
    this.products_count = category.products_count || 0;
    this.subcategories = category.subcategories 
      ? category.subcategories.map(sub => ({
          id: sub._id,
          titre: sub.titre,
          slug: sub.slug,
          imageUrl: sub.image_url,
          description: sub.description,
          status: sub.status,
          order: sub.order,
          productsCount: sub.products_count
        }))
      : [];
    
    this.createdAt = category.createdAt;
    this.updatedAt = category.updatedAt;
  }
}

class CategoryMinimalDTO {
  constructor(category) {
    this.id = category._id;
    this.titre = category.titre;
    this.slug = category.slug;
    this.image_url = category.image_url;
  }
}

class CategoryWithProductsDTO {
  constructor(category, products, pagination) {
    this.category = new CategoryMinimalDTO(category);
    this.products = products;
    this.pagination = pagination;
  }
}

module.exports = {
  CategoryDTO,
  CategoryListDTO,
  CategoryMinimalDTO,
  CategoryWithProductsDTO
};
