/**
 * SubCategory Data Transfer Objects
 * Transform and structure subcategory data for API responses
 */

const { CategoryMinimalDTO } = require('./CategoryDTO');

class SubCategoryDTO {
  constructor(subcategory) {
    this.id = subcategory._id;
    this.titre = subcategory.titre;
    this.slug = subcategory.slug;
    this.image_url = subcategory.image_url;
    this.description = subcategory.description;
    this.status = subcategory.status;
    this.order = subcategory.order;
    this.products_count = subcategory.products_count || 0;
    
    // Include parent category if populated
    if (subcategory.category) {
      if (subcategory.category._id) {
        this.category = new CategoryMinimalDTO(subcategory.category);
      } else {
        this.category = subcategory.category;
      }
    }
    
    this.createdAt = subcategory.createdAt;
    this.updatedAt = subcategory.updatedAt;
  }
}

class SubCategoryListDTO {
  constructor(subcategory) {
    this.id = subcategory._id;
    this.titre = subcategory.titre;
    this.slug = subcategory.slug;
    this.image_url = subcategory.image_url;
    this.status = subcategory.status;
    this.order = subcategory.order;
    this.products_count = subcategory.products_count || 0;
    
    // Include parent category if populated
    if (subcategory.category) {
      if (subcategory.category._id) {
        this.category = {
          id: subcategory.category._id,
          titre: subcategory.category.titre,
          slug: subcategory.category.slug
        };
      } else {
        this.category = subcategory.category;
      }
    }
  }
}

class SubCategoryMinimalDTO {
  constructor(subcategory) {
    this.id = subcategory._id;
    this.titre = subcategory.titre;
    this.slug = subcategory.slug;
    this.image_url = subcategory.image_url;
  }
}

class SubCategoryWithProductsDTO {
  constructor(subcategory, products, pagination) {
    this.subcategory = {
      id: subcategory._id,
      titre: subcategory.titre,
      slug: subcategory.slug,
      image_url: subcategory.image_url,
      category: subcategory.category ? {
        id: subcategory.category._id,
        titre: subcategory.category.titre,
        slug: subcategory.category.slug
      } : null
    };
    this.products = products;
    this.pagination = pagination;
  }
}

module.exports = {
  SubCategoryDTO,
  SubCategoryListDTO,
  SubCategoryMinimalDTO,
  SubCategoryWithProductsDTO
};
