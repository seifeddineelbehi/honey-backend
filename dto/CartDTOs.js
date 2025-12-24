/**
 * Cart Item DTO
 * UPDATED: Removed variant-specific fields, added honey product fields
 */
class CartItemDTO {
  constructor(item, itemData) {
    const isProduct = item.item_type === "product";

    this.item_type = item.item_type;
    this.id = itemData._id.toString();
    this.title = isProduct ? itemData.title : itemData.titre;
    this.slug = itemData.slug;
    this.subtitle = isProduct
      ? itemData.subtitle || ""
      : itemData.subtitle || "";
    this.cart_quantity = item.quantity;

    if (isProduct) {
      // UPDATED: Product-level fields (no variant)
      this.volume = itemData.volume;
      this.sku = itemData.sku;
      this.quantity_available = itemData.quantity;
      this.price = itemData.price;
      this.sale_price = itemData.sale_price;
      this.sale_starts_at = itemData.sale_starts_at;
      this.sale_expired_at = itemData.sale_expired_at;
      this.imgs = itemData.imgs || [];
      this.stock_status = itemData.stock_status;

      // Honey-specific attributes
      if (itemData.honey_attributes) {
        this.honey_attributes = {
          nectarSource: itemData.honey_attributes.nectar_source,
          color: itemData.honey_attributes.color,
        };
      }

      this.created_at = itemData.createdAt;
    } else {
      // Pack details (unchanged)
      this.price = itemData.pack_price;
      this.sale_price = itemData.pack_sale_price;
      this.quantity_available = itemData.quantity_available;
      this.stock_status = itemData.stock_status;
      this.sale_starts_at = itemData.sale_starts_at;
      this.sale_expired_at = itemData.sale_expired_at;
      this.images =
        itemData.image_url?.map((img, index) => ({
          url: typeof img === "string" ? img : img.url,
          alt:
            typeof img === "string"
              ? itemData.titre
              : img.alt || itemData.titre,
          isPrimary: index === 0,
        })) || [];
      this.created_at = itemData.createdAt;
    }
  }
}

class AddItemResponseDTO {
  constructor(data) {
    this.item = this._formatItem(data.item);
    this.cart_summary = {
      total_items: data.total_items,
      subtotal: data.subtotal,
      discount: data.discount,
      total: data.total,
    };
    this.action = data.action; // 'added' or 'updated'
    this.previous_quantity = data.previous_quantity || 0;
  }

  _formatItem(item) {
    if (item.item_type === "product") {
      return this._formatProductItem(item);
    } else if (item.item_type === "pack") {
      return this._formatPackItem(item);
    }
  }

  // UPDATED: Simplified product formatting (no variant)
  _formatProductItem(item) {
    const product = item.product;

    return {
      item_type: "product",
      id: product._id.toString(),
      title: product.title,
      slug: product.slug,
      subtitle: product.subtitle || "",
      cart_quantity: item.quantity,
      // Direct product fields
      volume: product.volume,
      sku: product.sku,
      quantity_available: product.quantity,
      price: product.price,
      sale_price: product.sale_price || null,
      sale_starts_at: product.sale_starts_at || null,
      sale_expired_at: product.sale_expired_at || null,
      imgs: product.imgs || [],
      stock_status: product.stock_status,
      // Honey attributes
      honey_attributes: product.honey_attributes
        ? {
            nectarSource: product.honey_attributes.nectar_source,
            color: product.honey_attributes.color,
          }
        : null,
      created_at: product.createdAt,
    };
  }

  _formatPackItem(item) {
    const pack = item.pack;

    return {
      item_type: "pack",
      id: pack._id.toString(),
      title: pack.titre,
      slug: pack.slug,
      subtitle: pack.subtitle || "",
      cart_quantity: item.quantity,
      price: pack.pack_price,
      sale_price: pack.pack_sale_price || null,
      quantity_available: pack.quantity_available,
      stock_status: pack.stock_status,
      sale_starts_at: pack.sale_starts_at || null,
      sale_expired_at: pack.sale_expired_at || null,
      images:
        pack.image_url?.map((img, index) => ({
          url: typeof img === "string" ? img : img.url,
          alt: typeof img === "string" ? pack.titre : img.alt || pack.titre,
          isPrimary: index === 0,
        })) || [],
      created_at: pack.createdAt,
    };
  }
}

// UPDATED: Simplified removed item (no variant_id)
class RemoveItemResponseDTO {
  constructor(data) {
    this.cart = new CartResponseDTO(data.cart);
    this.removed_item = {
      item_type: data.removed_item.item_type,
      id: data.removed_item.id,
      quantity: data.removed_item.quantity,
    };
  }
}

/**
 * Cart Response DTO
 */
class CartResponseDTO {
  constructor(cart) {
    this.cart_id = cart._id;
    this.items_count = cart.items_count;
    this.subtotal = Number(cart.subtotal.toFixed(2));
    this.discount = Number(cart.discount.toFixed(2));
    this.total = Number(cart.total.toFixed(2));

    // Map items to DTOs
    this.items = cart.items
      .filter((item) => {
        const itemData =
          item.item_type === "product" ? item.product : item.pack;
        return itemData !== null;
      })
      .map((item) => {
        const itemData =
          item.item_type === "product" ? item.product : item.pack;
        return new CartItemDTO(item, itemData);
      });

    this.expires_at = cart.expires_at;
    this.created_at = cart.createdAt;
    this.updated_at = cart.updatedAt;
  }
}

/**
 * Cart Verify Response DTO
 */
class CartVerifyResponseDTO {
  constructor(verificationResult) {
    this.is_valid = verificationResult.is_valid;
    this.summary = verificationResult.summary;
    this.items_status = verificationResult.items_status;
    this.warnings = verificationResult.warnings;
    this.errors = verificationResult.errors;

    if (verificationResult.cart_totals) {
      this.cart_totals = {
        subtotal: Number(verificationResult.cart_totals.subtotal.toFixed(2)),
        discount: Number(verificationResult.cart_totals.discount.toFixed(2)),
        total: Number(verificationResult.cart_totals.total.toFixed(2)),
      };
    }
  }
}

/**
 * Product Summary DTO for checkCart
 * UPDATED: No variants array
 */
class ProductSummaryDTO {
  constructor(product) {
    this._id = product._id.toString();
    this.title = product.title;
    this.slug = product.slug;
    this.subtitle = product.subtitle || "";
    this.volume = product.volume;
    this.sku = product.sku;
    this.quantity = product.quantity;
    this.price = product.price;
    this.sale_price = product.sale_price;
    this.imgs = product.imgs || [];
    this.stock_status = product.stock_status;
    this.createdAt = product.createdAt;

    // Honey attributes
    if (product.honey_attributes) {
      this.honey_attributes = {
        nectarSource: product.honey_attributes.nectar_source,
        color: product.honey_attributes.color,
      };
    }

    // Multiple subcategories
    if (product.subcategories && product.subcategories.length > 0) {
      this.subcategories = product.subcategories.map((sub) => ({
        titre: sub.titre,
        slug: sub.slug,
      }));
    }
  }
}

/**
 * Pack Summary DTO for checkCart
 */
class PackSummaryDTO {
  constructor(pack) {
    this.id = pack._id.toString();
    this.title = pack.titre;
    this.slug = pack.slug;
    this.subtitle = pack.subtitle || "";
    this.short_description = pack.short_description || "";
    this.quantity_available = pack.quantity_available;
    this.price = pack.pack_price;
    this.sale_price = pack.pack_sale_price;
    this.sale_starts_at = pack.sale_starts_at;
    this.sale_expired_at = pack.sale_expired_at;
    this.stock_status = pack.stock_status;
    this.pack_type = pack.pack_type;

    if (pack.category) {
      this.sub_categories = [
        {
          titre: pack.category.titre,
          slug: pack.category.slug,
        },
      ];
    }

    // Format images
    if (pack.image_url && Array.isArray(pack.image_url)) {
      this.images = [
        {
          color: "",
          color_name: "",
          imgs: pack.image_url,
        },
      ];
    }

    // Include products in pack
    if (pack.products && Array.isArray(pack.products)) {
      this.products = pack.products.map((p) => ({
        product_id: p.product?._id?.toString(),
        title: p.product?.title,
        slug: p.product?.slug,
        quantity: p.quantity,
      }));
    }
  }
}

/**
 * Check Cart Response DTO
 * UPDATED: Products no longer have variants
 */
class CheckCartResponseDTO {
  constructor(data) {
    this.products = data.products.map((product) =>
      this._formatProduct(product)
    );
    this.packs = data.packs.map((pack) => this._formatPack(pack));
    this.recommended_products = data.recommended_products.map((product) =>
      this._formatRecommendedProduct(product)
    );
  }

  // UPDATED: No variants array
  _formatProduct(product) {
    return {
      id: product._id.toString(),
      title: product.title,
      slug: product.slug,
      subtitle: product.subtitle || "",
      short_description: product.short_description || "",
      volume: product.volume,
      sku: product.sku,
      quantity: product.quantity,
      price: product.price,
      sale_price: product.sale_price || null,
      sale_starts_at: product.sale_starts_at || null,
      sale_expired_at: product.sale_expired_at || null,
      imgs: product.imgs || [],
      stock_status: product.stock_status,
      honey_attributes: product.honey_attributes
        ? {
            nectarSource: product.honey_attributes.nectar_source,
            color: product.honey_attributes.color,
          }
        : null,
      created_at: product.createdAt,
    };
  }

  _formatPack(pack) {
    return {
      id: pack._id.toString(),
      title: pack.titre,
      slug: pack.slug,
      subtitle: pack.subtitle || "",
      short_description: pack.short_description || "",
      image_url: pack.image_url,
      pack_price: pack.pack_price,
      pack_sale_price: pack.pack_sale_price || null,
      stock_status: pack.stock_status,
      quantity_available: pack.quantity_available,
      sale_starts_at: pack.sale_starts_at || null,
      sale_expired_at: pack.sale_expired_at || null,
      category: pack.category
        ? {
            title: pack.category.titre,
            slug: pack.category.slug,
          }
        : null,
      products: pack.products || [],
      created_at: pack.createdAt,
    };
  }

  // UPDATED: No variants
  _formatRecommendedProduct(product) {
    return {
      id: product._id.toString(),
      title: product.title,
      slug: product.slug,
      subtitle: product.subtitle || "",
      volume: product.volume,
      sku: product.sku,
      quantity: product.quantity,
      price: product.price,
      sale_price: product.sale_price || null,
      sale_starts_at: product.sale_starts_at || null,
      sale_expired_at: product.sale_expired_at || null,
      imgs: product.imgs || [],
      stock_status: product.stock_status,
    };
  }
}

/**
 * Merge Cart Response DTO
 */
class MergeCartResponseDTO {
  constructor(mergeResult) {
    this.cart = new CartResponseDTO(mergeResult.cart);
    this.merge_summary = {
      items_added: mergeResult.merge_summary.items_added,
      items_updated: mergeResult.merge_summary.items_updated,
      items_skipped: mergeResult.merge_summary.items_skipped,
      errors_count: mergeResult.merge_summary.errors_count,
    };
    this.merge_details = {
      added: mergeResult.merge_details.added || [],
      updated: mergeResult.merge_details.updated || [],
      skipped: mergeResult.merge_details.skipped || [],
      errors: mergeResult.merge_details.errors || [],
    };
  }
}

module.exports = {
  CartItemDTO,
  CartResponseDTO,
  CartVerifyResponseDTO,
  ProductSummaryDTO,
  PackSummaryDTO,
  CheckCartResponseDTO,
  AddItemResponseDTO,
  RemoveItemResponseDTO,
  MergeCartResponseDTO,
};
