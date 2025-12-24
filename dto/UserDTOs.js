/**
 * Data Transfer Objects (DTOs) for User-related responses
 * These classes format and standardize API responses
 */

// ========== AUTHENTICATION DTOs ==========

/**
 * Response DTO for successful authentication (login)
 * Returns user info, tokens, and expiry times
 */
class AuthResponseDTO {
  constructor(user, accessToken, refreshToken) {
    this.success = true;
    this.user = {
      id: user._id,
      email: user.email,
      firstName: user.firstName || null,
      lastName: user.lastName || null,
      phone: user.phone || null,
      isEmailVerified: user.isEmailVerified,
      isActive: user.isActive,
      createdAt: user.createdAt,
    };
    this.accessToken = `Bearer ${accessToken}`;
    this.accessTokenExpiry = new Date(
      Date.now() + 15 * 60 * 1000
    ).toISOString(); // 15 minutes
    // refreshToken is sent via httpOnly cookie, not in response body
  }
}

/**
 * Basic user response DTO
 * Used for registration, profile updates
 */
class UserResponseDTO {
  constructor(user) {
    this.success = true;
    this.user = {
      id: user._id,
      email: user.email,
      firstName: user.firstName || null,
      lastName: user.lastName || null,
      phone: user.phone || null,
      isNotified: user.isNotified,
      isEmailVerified: user.isEmailVerified,
      isActive: user.isActive,
      isNotified: user.isNotified,
      createdAt: user.createdAt,
    };
  }
}

/**
 * Detailed user profile response DTO
 * Includes additional information like address count, wishlist count
 */
class UserProfileResponseDTO {
  constructor(user) {
    this.success = true;
    this.profile = {
      id: user._id,
      email: user.email,
      firstName: user.firstName || null,
      lastName: user.lastName || null,
      phone: user.phone || null,
      isEmailVerified: user.isEmailVerified,
      isActive: user.isActive,
      isNotified: user.isNotified,
      addressCount: user.addressCount,
      wishlistCount: user.wishlistCount,
      defaultAddress: user.defaultAddress
        ? {
            id: user.defaultAddress._id,
            firstName: user.defaultAddress.firstName,
            lastName: user.defaultAddress.lastName,
            phone: user.defaultAddress.phone,
            address: user.defaultAddress.address,
            governorate: user.defaultAddress.governorate,
            city: user.defaultAddress.city,
            postalCode: user.defaultAddress.postalCode,
            label: user.defaultAddress.label,
            isDefault: user.defaultAddress.isDefault,
          }
        : null,
      lastLogin: user.lastLogin || null,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}

// ========== ADDRESS DTOs ==========

/**
 * Single address response DTO
 */
class AddressResponseDTO {
  constructor(address) {
    this.success = true;
    this.address = {
      id: address._id,
      firstName: address.firstName,
      lastName: address.lastName,
      phone: address.phone,
      address: address.address,
      governorate: address.governorate,
      city: address.city,
      postalCode: address.postalCode,
      label: address.label,
      isDefault: address.isDefault,
      createdAt: address.createdAt,
    };
  }
}

/**
 * List of addresses response DTO
 */
class AddressListResponseDTO {
  constructor(addresses) {
    this.success = true;
    this.count = addresses.length;
    this.addresses = addresses.map((addr) => ({
      id: addr._id,
      firstName: addr.firstName,
      lastName: addr.lastName,
      phone: addr.phone,
      address: addr.address,
      governorate: addr.governorate,
      city: addr.city,
      postalCode: addr.postalCode,
      label: addr.label,
      isDefault: addr.isDefault,
      createdAt: addr.createdAt,
    }));
  }
}

// ========== WISHLIST DTOs ==========

/**
 * Single wishlist item response DTO
 * Includes product details
 */
class WishlistItemResponseDTO {
  constructor(wishlistItem, product = null, pack = null) {
    this.itemType = wishlistItem.itemType;
    this.addedAt = wishlistItem.addedAt;

    if (wishlistItem.itemType === "product" && product) {
      this.product = {
        id: product._id,
        title: product.title,
        slug: product.slug,
        volume: product.volume,
        sku: product.sku,
        price: product.price,
        sale_price: product.sale_price,
        imgs: product.imgs,
        honey_attributes: {
          nectarSource: product.honey_attributes?.nectar_source,
          color: product.honey_attributes?.color,
        },
      };
    } else if (wishlistItem.itemType === "pack" && pack) {
      const packSubCategories = this._extractSubCategories(pack.products);
      const packImages = this._determinePackImages(pack);
      this.pack = {
        id: pack._id,
        titre: pack.titre,
        slug: pack.slug,
        label: pack.label,
        createdAt: pack.createdAt,
        sub_categories: packSubCategories,
        short_description: pack.short_description || "",
        pack_price: pack.pack_price,
        pack_sale_price: pack.pack_sale_price,
        sale_starts_at: pack.sale_starts_at,
        sale_expired_at: pack.sale_expired_at,
        image_url: packImages,
        products: pack.products.map((p) => ({
          product: p.product
            ? {
                id: p.product._id,
                title: p.product.title,
                slug: p.product.slug,
              }
            : null,
          quantity: p.quantity,
        })),
      };
    }
  }
  _extractSubCategories(products) {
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

  _determinePackImages(pack) {
    let packImages = [];

    if (pack.image_url?.length > 0) {
      // Use pack images
      const primaryPackImage =
        pack.image_url.find((img) => img.isPrimary) || pack.image_url[0];
      packImages = [
        {
          color: "",
          color_name: "",
          imgs: [
            {
              url: primaryPackImage.url,
              alt: primaryPackImage.alt,
              isPrimary: true,
            },
          ],
        },
      ];
    } else if (pack.products.length > 0 && pack.products[0].product) {
      // Use first variant image of first product
      const firstProduct = pack.products[0].product;
      const firstVariant = firstProduct.variants?.[0];

      if (firstVariant) {
        const primaryImage =
          firstVariant.imgs.find((img) => img.isPrimary) ||
          firstVariant.imgs[0];
        packImages = [
          {
            color: firstVariant.color,
            color_name: firstVariant.color_name,
            imgs: [
              {
                url: primaryImage.url,
                alt: primaryImage.alt,
                isPrimary: true,
              },
            ],
          },
        ];
      }
    }

    return packImages;
  }
  _getVariantInfo(product, variantId) {
    const variants = product.variants.map((variant) => ({
      id: variant._id,
      ...(variant.toObject ? variant.toObject() : variant),
    }));
    const variant = variants.find(
      (v) => v.id.toString() === variantId.toString()
    );
    if (!variant) return null;

    return {
      id: variant._id,
      color: variant.color,
      color_name: variant.color_name,
      sku: variant.sku,
      price: variant.price,
      sale_price: variant.sale_price,
      sale_starts_at: variant.sale_starts_at,
      sale_expired_at: variant.sale_expired_at,

      quantity: variant.quantity,
      imgs: variant.imgs,
    };
  }
}

/**
 * Full wishlist response DTO
 * Returns all wishlist items with product details
 */
class WishlistResponseDTO {
  constructor(wishlistItems, products = [], packs = []) {
    this.success = true;
    this.count = wishlistItems.length;
    this.items = wishlistItems
      .map((item) => {
        if (item.itemType === "product") {
          const product = products.find(
            (p) => p._id.toString() === item.product.toString()
          );
          return new WishlistItemResponseDTO(item, product, null);
        } else if (item.itemType === "pack") {
          const pack = packs.find(
            (p) => p._id.toString() === item.pack.toString()
          );
          return new WishlistItemResponseDTO(item, null, pack);
        }
        return null;
      })
      .filter(Boolean);
  }
}
// ========== EXPORTS ==========

module.exports = {
  AuthResponseDTO,
  UserResponseDTO,
  UserProfileResponseDTO,
  AddressResponseDTO,
  AddressListResponseDTO,
  WishlistItemResponseDTO,
  WishlistResponseDTO,
};
