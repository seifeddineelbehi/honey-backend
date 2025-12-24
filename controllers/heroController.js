const heroService = require('../services/heroService');
const asyncHandler = require('express-async-handler');
const { validationResult } = require('express-validator');


/**
 * @desc    Get all heroes
 * @route   GET /api/heroes
 * @access  Public
 */
exports.getAllHeroes = asyncHandler(async (req, res) => {
  const result = await heroService.getAllHeroes();
  
  res.status(200).json({
    success: true,
    count: result.count,
    data: result.heroes
  });
});

/**
 * @desc    Get active hero
 * @route   GET /api/heroes/active
 * @access  Public
 */
exports.getActiveHero = asyncHandler(async (req, res) => {
  const hero = await heroService.getActiveHero();
  
  if (!hero) {
    return res.status(404).json({
      success: false,
      message: 'Aucun hero actif trouvé'
    });
  }
  
  res.status(200).json({
    success: true,
    data: hero
  });
});

/**
 * @desc    Get hero by ID
 * @route   GET /api/heroes/:id
 * @access  Public
 */
exports.getHeroById = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      success: false,
      errors: errors.array() 
    });
  }

  const hero = await heroService.getHeroById(req.params.id);
  
  if (!hero) {
    return res.status(404).json({
      success: false,
      message: 'Hero non trouvé'
    });
  }
  
  res.status(200).json({
    success: true,
    data: hero
  });
});

/**
 * @desc    Get hero by slug
 * @route   GET /api/heroes/slug/:slug
 * @access  Public
 */
exports.getHeroBySlug = asyncHandler(async (req, res) => {
  const hero = await heroService.getHeroBySlug(req.params.slug);
  
  if (!hero) {
    return res.status(404).json({
      success: false,
      message: 'Hero non trouvé'
    });
  }
  
  res.status(200).json({
    success: true,
    data: hero
  });
});
