class HeroDto {
  constructor(heroProduct) {
    if (!heroProduct) return null;

    this.titre = heroProduct.titre;
    this.image_url = heroProduct.image_url;
    this.description = heroProduct.description || "";
    this.button_text = heroProduct.button_text || "";
    this.is_active = heroProduct.is_active;
    this.slug = heroProduct.slug;
  }
}

class BestSellerProductDto {
  constructor(product) {
    this.id = product._id;
    this.title = product.title;
    this.subtitle = product.subtitle || "";
    this.created_at = product.createdAt;
    this.variants = product.variants.map((variant) => ({
      id: variant._id,
      ...(variant.toObject ? variant.toObject() : variant),
    }));
  }
}

class BestSellerSectionDto {
  constructor(products) {
    this.title = "best seller";
    this.status = products.length > 0;
    this.products = products.map((p) => new BestSellerProductDto(p));
  }
}

class FeaturedProductDto {
  constructor(product) {
    if (!product) return null;

    this.id = product._id;
    this.title = product.title;
    this.subtitle = product.subtitle || "";
    this.short_description = product.short_description;
    this.variants = product.variants;
  }
}

class CategoryDto {
  constructor(category) {
    this.id = category._id;
    this.titre = category.titre;
    this.slug = category.slug;
    this.image_url = category.image_url;
    this.products_count = category.products_count || 0;
  }
}

class PackDto {
  constructor(pack) {
    // Extract unique subcategories
    const packSubCategories = this._extractSubCategories(pack.products);

    // Determine pack images
    const packImages = this._determinePackImages(pack);

    // Determine subtitle
    const subtitle = this._determineSubtitle(pack);

    this.id = pack._id;
    this.title = pack.titre;
    this.slug = pack.slug;
    this.subtitle = subtitle;
    this.sub_categories = packSubCategories;
    this.quantity_available = pack.quantity_available || 0;
    this.images = packImages;
    this.price = pack.pack_price;
    this.sale_price = pack.pack_sale_price;
    this.sale_starts_at = pack.sale_starts_at || null;
    this.sale_expired_at = pack.sale_expired_at || null;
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

  _determineSubtitle(pack) {
    const firstProduct = pack.products[0]?.product;
    return firstProduct?.subtitle || pack.short_description || "";
  }
}

class PacksSectionDto {
  constructor(packs) {
    const featuredPack = packs.find((pack) => pack.is_featured) || packs[0];

    this.titre = "nos packs";
    this.image_url = featuredPack?.image_url?.[0]?.url || null;
    this.label = featuredPack?.label || "NOS ROUTINES";
    this.packs = packs.map((pack) => new PackDto(pack));
  }
}

class HomePageDto {
  constructor(data) {
    this.hero_section = data.hero_section
      ? new HeroDto(data.hero_section)
      : null;
    this.best_seller_section = new BestSellerSectionDto(data.best_sellers);
    this.featured_product_section = data.featured_product
      ? new FeaturedProductDto(data.featured_product)
      : null;
    this.categories_section = data.categories.map(
      (cat) => new CategoryDto(cat)
    );
    this.packs_section = new PacksSectionDto(data.packs);
  }
}

module.exports = {
  HeroDto,
  BestSellerProductDto,
  BestSellerSectionDto,
  FeaturedProductDto,
  CategoryDto,
  PackDto,
  PacksSectionDto,
  HomePageDto,
};
