const CategoryService = require('../services/CategoryService');
const { SuccessResponseDTO, ErrorResponseDTO } = require('../dto/BaseResponseDTO');


/**
 * @desc    Get all categories
 * @route   GET /api/categories
 * @access  Public
 */
exports.getAllCategories = async (req, res) => {
  try {
    const result = await CategoryService.getAllCategories(req.query);

    res.status(200).json(
      new SuccessResponseDTO(
        'Catégories récupérées avec succès',
        result
      )
    );
  } catch (error) {
    const statusCode = error.statusCode || 500;
    res.status(statusCode).json(
      new ErrorResponseDTO(
        error.message || 'Erreur lors de la récupération des catégories',
        statusCode
      )
    );
  }
};

/**
 * @desc    Get category by ID
 * @route   GET /api/categories/:id
 * @access  Public
 */
exports.getCategoryById = async (req, res) => {
  try {
    const category = await CategoryService.getCategoryById(req.params.id);

    res.status(200).json(
      new SuccessResponseDTO(
        'Catégorie récupérée avec succès',
        { category }
      )
    );
  } catch (error) {
    const statusCode = error.statusCode || 500;
    res.status(statusCode).json(
      new ErrorResponseDTO(
        error.message || 'Erreur lors de la récupération de la catégorie',
        statusCode
      )
    );
  }
};

/**
 * @desc    Get category by slug
 * @route   GET /api/categories/slug/:slug
 * @access  Public
 */
exports.getCategoryBySlug = async (req, res) => {
  try {
    const category = await CategoryService.getCategoryBySlug(req.params.slug);

    res.status(200).json(
      new SuccessResponseDTO(
        'Catégorie récupérée avec succès',
        { category }
      )
    );
  } catch (error) {
    const statusCode = error.statusCode || 500;
    res.status(statusCode).json(
      new ErrorResponseDTO(
        error.message || 'Erreur lors de la récupération de la catégorie',
        statusCode
      )
    );
  }
};

/**
 * @desc    Get products of a category
 * @route   GET /api/categories/:id/products
 * @access  Public
 */
exports.getCategoryProducts = async (req, res) => {
  try {
    const result = await CategoryService.getCategoryProducts(
      req.params.id,
      req.query
    );

    res.status(200).json(
      new SuccessResponseDTO(
        'Produits récupérés avec succès',
        result
      )
    );
  } catch (error) {
    const statusCode = error.statusCode || 500;
    res.status(statusCode).json(
      new ErrorResponseDTO(
        error.message || 'Erreur lors de la récupération des produits',
        statusCode
      )
    );
  }
}

exports.getCategoryProductsBySlug = async (req, res) => {
  try {
    const result = await CategoryService.getCategoryProductsBySlug(
      req.params.slug,
      req.query
    );

    res.status(200).json(
      new SuccessResponseDTO(
        'Produits récupérés avec succès',
        result
      )
    );
  } catch (error) {
    const statusCode = error.statusCode || 500;
    res.status(statusCode).json(
      new ErrorResponseDTO(
        error.message || 'Erreur lors de la récupération des produits',
        statusCode
      )
    );
  }
}

