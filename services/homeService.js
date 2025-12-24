const Product = require("../models/ProductModel");
const Category = require("../models/CategoryModel");
const Pack = require("../models/PackModel");
const Hero = require("../models/HeroModel");
const { HomePageDto } = require("../dto/homeDto");
const {
  addPresignedUrlsToProducts,
  addPresignedUrlsToProduct,
  addPresignedUrlsToPacks,
  addPresignedUrlToHero,
  addPresignedUrlToCategories,
} = require("../middleware/upload");
class HomeService {
  /**
   * Get all data for home page
   * @returns {Promise<HomePageDto>}
   */
  async getHomePageData() {
    try {
      const [hero_section, best_sellers, featured_product, categories, packs] =
        await Promise.all([
          this._getHeroSection(),
          this._getBestSellers(),
          this._getFeaturedProduct(),
          this._getCategories(),
          this._getPacks(),
        ]);

      const homeData = new HomePageDto({
        hero_section,
        best_sellers,
        featured_product,
        categories,
        packs,
      });

      return homeData;
    } catch (error) {
      throw new Error(`Error fetching home page data: ${error.message}`);
    }
  }

  /**
   * Get hero section data
   * @private
   * @returns {Promise<Object|null>}
   */
  async _getHeroSection() {
    const hero = await Hero.findOne({ is_active: true }).sort("-createdAt");

    const heroWithUrl = await addPresignedUrlToHero(hero);

    return heroWithUrl;
  }

  /**
   * Get best seller products
   * @private
   * @returns {Promise<Array>}
   */
  async _getBestSellers() {
    const products = await Product.find({
      is_best_seller: true,
      status: true,
    })
      .select("title subtitle variants createdAt")
      .limit(4)
      .sort("-orders_count");

    const productsWithUrls = await addPresignedUrlsToProducts(products);
    return productsWithUrls;
  }

  /**
   * Get featured product
   * @private
   * @returns {Promise<Object|null>}
   */
  async _getFeaturedProduct(excludeHeroId = null) {
    const query = {
      is_featured: true,
      status: true,
    };

    if (excludeHeroId) {
      query._id = { $ne: excludeHeroId };
    }

    const product = await Product.findOne(query)
      .select("title subtitle variants short_description")
      .sort("-createdAt");

    const productWithUrl = await addPresignedUrlsToProduct(product);

    return productWithUrl;
  }

  /**
   * Get categories
   * @private
   * @returns {Promise<Array>}
   */
  async _getCategories() {
    const category = await Category.find({ status: true })
      .select("titre slug image_url products_count")
      .sort("order")
      .limit(3);

    const categoryWithUrl = await addPresignedUrlToCategories(category);
    return categoryWithUrl;
  }

  /**
   * Get packs with populated products
   * @private
   * @returns {Promise<Array>}
   */
  async _getPacks() {
    const packs = await Pack.find({ status: true })
      .populate({
        path: "products.product",
        select: "title slug subtitle variants subcategory createdAt",
        populate: {
          path: "subcategory",
          select: "titre slug",
        },
      })
      .select(
        "titre slug label short_description image_url products pack_price pack_sale_price is_featured quantity_available"
      )
      .limit(4)
      .sort("-orders_count");

    // Add presigned URLs to packs and their products
    const packsWithUrls = await addPresignedUrlsToPacks(packs);

    return packsWithUrls;
  }
}

module.exports = new HomeService();
