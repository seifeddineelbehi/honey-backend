/**
 * Pack Product DTO
 */
class PackProductDTO {
  constructor(packProduct) {
    this.product = packProduct.product
      ? {
          id: packProduct.product._id || packProduct.product,
          title: packProduct.product.title,
          slug: packProduct.product.slug,
          subtitle: packProduct.product.subtitle,
          variants: packProduct.product.variants,
        }
      : null;
    this.quantity = packProduct.quantity || 1;
  }
}

/**
 * Pack Image DTO
 */
class PackImageDTO {
  constructor(image) {
    this.url = image.url;
    this.alt = image.alt;
    this.isPrimary = image.isPrimary || false;
  }
}

/**
 * Pack DTO - Full pack details
 */
class PackDTO {
  _extractSubCategories(products) {
    console.log("products");
    console.log(products);
    const subCategories = products
      .map((item) => {
        if (item.product?.subcategory) {
          return {
            titre: item.product.subcategory.titre,
            slug: item.product.subcategory.slug,
          };
        }
        return null;
      })
      .filter(Boolean);

    // Remove duplicates based on titre
    return subCategories.reduce((acc, current) => {
      const exists = acc.find((item) => item.titre === current.titre);
      if (!exists) {
        acc.push(current);
      }
      return acc;
    }, []);
  }

  constructor(pack) {
    const packSubCategories = this._extractSubCategories(pack.products);

    this.sub_categories = packSubCategories;
    this.id = pack._id;
    this.titre = pack.titre;
    this.slug = pack.slug;
    this.label = pack.label || "NOS ROUTINES";
    this.short_description = pack.short_description || "";
    this.description = pack.description || "";
    this.image_url = pack.image_url?.map((img) => new PackImageDTO(img)) || [];
    this.products = pack.products?.map((p) => new PackProductDTO(p)) || [];
    this.pack_price = pack.pack_price;
    this.pack_sale_price = pack.pack_sale_price;
    this.sale_starts_at = pack.sale_starts_at;
    this.sale_expired_at = pack.sale_expired_at;

    this.pack_type = pack.pack_type;
    this.status = pack.status;
    this.is_featured = pack.is_featured;
    this.stock_status = pack.stock_status;
    this.quantity_available = pack.quantity_available;
    this.category = pack.category
      ? {
          id: pack.category._id || pack.category,
          titre: pack.category.titre,
          slug: pack.category.slug,
          image_url: pack.category.image_url,
        }
      : null;
    this.tags = pack.tags || [];
    this.orders_count = pack.orders_count || 0;
    this.savings = pack.savings || 0;
    this.createdAt = pack.createdAt;
    this.updatedAt = pack.updatedAt;
  }
}

/**
 * Pack Summary DTO - For list views
 */
class PackSummaryDTO {
  _extractSubCategories(products) {
    console.log("products");
    console.log(products);
    const subCategories = products
      .map((item) => {
        if (item.product?.subcategory) {
          return {
            titre: item.product.subcategory.titre,
            slug: item.product.subcategory.slug,
          };
        }
        return null;
      })
      .filter(Boolean);

    // Remove duplicates based on titre
    return subCategories.reduce((acc, current) => {
      const exists = acc.find((item) => item.titre === current.titre);
      if (!exists) {
        acc.push(current);
      }
      return acc;
    }, []);
  }

  constructor(pack) {
    const packSubCategories = this._extractSubCategories(pack.products);
    this.sub_categories = packSubCategories;
    this.id = pack._id;
    this.titre = pack.titre;
    this.slug = pack.slug;
    this.label = pack.label || "NOS ROUTINES";
    this.short_description = pack.short_description || "";
    this.primaryImage =
      pack.image_url?.find((img) => img.isPrimary) ||
      pack.image_url?.[0] ||
      null;
    this.productsCount = pack.products?.length || 0;
    this.pack_price = pack.pack_price;
    this.pack_sale_price = pack.pack_sale_price;
    this.sale_starts_at = pack.sale_starts_at;
    this.sale_expired_at = pack.sale_expired_at;
    this.pack_type = pack.pack_type;
    this.status = pack.status;
    this.is_featured = pack.is_featured;
    this.stock_status = pack.stock_status;
    this.quantity_available = pack.quantity_available;
    this.orders_count = pack.orders_count || 0;
    this.savings = pack.savings || 0;
    this.createdAt = pack.createdAt;
  }
}

/**
 * Pack Response DTO - Single pack response
 */
class PackResponseDTO {
  constructor(pack) {
    this.success = true;
    this.data = new PackDTO(pack);
  }
}

/**
 * Pack List Response DTO - Multiple packs response with pagination
 */
class PackListResponseDTO {
  constructor(packs, total, page, limit) {
    this.success = true;
    this.data = packs.map((pack) => new PackSummaryDTO(pack));
    this.pagination = {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalItems: total,
      itemsPerPage: limit,
      hasNextPage: page < Math.ceil(total / limit),
      hasPrevPage: page > 1,
    };
  }
}

/**
 * Pack Created Response DTO
 */
class PackCreatedResponseDTO {
  constructor(pack) {
    this.success = true;
    this.message = "Pack créé avec succès";
    this.data = new PackDTO(pack);
  }
}

/**
 * Pack Updated Response DTO
 */
class PackUpdatedResponseDTO {
  constructor(pack) {
    this.success = true;
    this.message = "Pack mis à jour avec succès";
    this.data = new PackDTO(pack);
  }
}

/**
 * Pack Deleted Response DTO
 */
class PackDeletedResponseDTO {
  constructor() {
    this.success = true;
    this.message = "Pack supprimé avec succès";
    this.data = {};
  }
}

/**
 * Pack Status Toggle Response DTO
 */
class PackStatusToggleResponseDTO {
  constructor(pack, message) {
    this.success = true;
    this.message = message;
    this.data = {
      id: pack._id,
      status: pack.status,
    };
  }
}

/**
 * Pack Featured Toggle Response DTO
 */
class PackFeaturedToggleResponseDTO {
  constructor(pack, message) {
    this.success = true;
    this.message = message;
    this.data = {
      id: pack._id,
      is_featured: pack.is_featured,
    };
  }
}

module.exports = {
  PackDTO,
  PackSummaryDTO,
  PackResponseDTO,
  PackListResponseDTO,
  PackCreatedResponseDTO,
  PackUpdatedResponseDTO,
  PackDeletedResponseDTO,
  PackStatusToggleResponseDTO,
  PackFeaturedToggleResponseDTO,
  PackProductDTO,
  PackImageDTO,
};
