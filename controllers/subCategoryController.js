const SubCategoryService = require('../services/SubCategoryService');
const { SuccessResponseDTO, ErrorResponseDTO } = require('../dto/BaseResponseDTO');

/**
 * @desc    Get all subcategories
 * @route   GET /api/subcategories
 * @access  Public
 */
exports.getAllSubCategories = async (req, res) => {
  try {
    const result = await SubCategoryService.getAllSubCategories(req.query);

    res.status(200).json(
      new SuccessResponseDTO(
        'Sous-catégories récupérées avec succès',
        result
      )
    );
  } catch (error) {
    const statusCode = error.statusCode || 500;
    res.status(statusCode).json(
      new ErrorResponseDTO(
        error.message || 'Erreur lors de la récupération des sous-catégories',
        statusCode
      )
    );
  }
};


exports.getSubCategoriesByCategory = async (req, res) => {
  try {
    const result = await SubCategoryService.getSubCategoriesByCategory(
      req.params.categoryId
    );

    res.status(200).json(
      new SuccessResponseDTO(
        'Sous-catégories récupérées avec succès',
        result
      )
    );
  } catch (error) {
    const statusCode = error.statusCode || 500;
    res.status(statusCode).json(
      new ErrorResponseDTO(
        error.message || 'Erreur lors de la récupération des sous-catégories',
        statusCode
      )
    );
  }
};


exports.getSubCategoryById = async (req, res) => {
  try {
    const subcategory = await SubCategoryService.getSubCategoryById(req.params.id);

    res.status(200).json(
      new SuccessResponseDTO(
        'Sous-catégorie récupérée avec succès',
        { subcategory }
      )
    );
  } catch (error) {
    const statusCode = error.statusCode || 500;
    res.status(statusCode).json(
      new ErrorResponseDTO(
        error.message || 'Erreur lors de la récupération de la sous-catégorie',
        statusCode
      )
    );
  }
};

exports.getSubCategoryBySlug = async (req, res) => {
  try {
    const subcategory = await SubCategoryService.getSubCategoryBySlug(req.params.slug);

    res.status(200).json(
      new SuccessResponseDTO(
        'Sous-catégorie récupérée avec succès',
        { subcategory }
      )
    );
  } catch (error) {
    const statusCode = error.statusCode || 500;
    res.status(statusCode).json(
      new ErrorResponseDTO(
        error.message || 'Erreur lors de la récupération de la sous-catégorie',
        statusCode
      )
    );
  }
};

exports.getSubCategoryProducts = async (req, res) => {
  try {
    const result = await SubCategoryService.getSubCategoryProducts(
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
};

exports.getSubCategoryProductsBySlug = async (req, res) => {
  try {
    const result = await SubCategoryService.getSubCategoryProductsBySlug(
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
};

