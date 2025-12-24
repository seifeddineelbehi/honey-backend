const Product = require("../models/ProductModel");
const Pack = require("../models/PackModel");
const { PackDto } = require("../dto/homeDto");
const {
  addPresignedUrlsToProducts,
  addPresignedUrlsToPacks,
} = require("../middleware/upload");

// @desc    Suggestions de recherche en temps réel
// @route   GET /api/search/suggestions
// @access  Public
exports.getSearchSuggestions = async (req, res) => {
  try {
    const { q, limit = 8, type = "all" } = req.query;

    // Retourner un tableau vide si la recherche est trop courte
    if (!q || q.trim().length < 2) {
      return res.status(200).json({
        success: true,
        data: {
          products: [],
          packs: [],
          total_count: 0,
        },
      });
    }

    const searchQuery = q.trim();
    const searchLimit = parseInt(limit);
    const searchRegex = new RegExp(searchQuery, "i");

    let products = [];
    let packs = [];

    // ✅ Rechercher dans les produits
    if (type === "all" || type === "products") {
      const rawProducts = await Product.find({
        status: true,
        $or: [{ title: searchRegex }, { subtitle: searchRegex }],
      })
        .select("title subtitle slug createdAt variants")
        .limit(searchLimit)
        .sort("title")
        .lean();

      // Add presigned URLs to product variants
      products = await addPresignedUrlsToProducts(rawProducts);
    }

    // ✅ Rechercher dans les packs (with same structure as home page)
    if (type === "all" || type === "packs") {
      const rawPacks = await Pack.find({
        status: true,
        $or: [{ titre: searchRegex }, { short_description: searchRegex }],
      })
        .populate({
          path: "products.product",
          select: "title slug subtitle variants subcategory",
          populate: {
            path: "subcategory",
            select: "titre slug",
          },
        })
        .select(
          "titre slug label short_description image_url products pack_price sale_starts_at sale_expired_at pack_sale_price is_featured quantity_available"
        )
        .limit(searchLimit)
        .sort("titre")
        .lean();

      // Add presigned URLs to packs and their products
      const packsWithUrls = await addPresignedUrlsToPacks(rawPacks);

      // Transform to same DTO structure as home page
      packs = packsWithUrls.map((pack) => new PackDto(pack));
    }

    res.status(200).json({
      success: true,
      query: searchQuery,
      data: {
        products,
        packs,
        total_count: products.length + packs.length,
      },
    });
  } catch (error) {
    console.error("❌ Erreur dans getSearchSuggestions:", error);
    res.status(500).json({
      success: false,
      message: "Erreur lors de la récupération des suggestions",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};
