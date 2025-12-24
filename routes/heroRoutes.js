const express = require('express');
const router = express.Router();
const {
  createHero,
  getAllHeroes,
  getActiveHero,
  getHeroById,
  getHeroBySlug,
  updateHero,
  setActiveHero, 
  deleteHero
} = require('../controllers/heroController');
const {
  getHeroValidator
} = require('../validators/heroValidator');

// Routes publiques
router.get('/', getAllHeroes);
router.get('/active', getActiveHero);
router.get('/slug/:slug', getHeroBySlug);
router.get('/:id', getHeroValidator, getHeroById);


module.exports = router;