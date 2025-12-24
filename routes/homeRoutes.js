const express = require('express');
const router = express.Router();
const { getHomePageData } = require('../controllers/homeController');

// @route   GET /api/home
// @desc    Obtenir toutes les données pour la page d'accueil
// @access  Public
router.get('/home', getHomePageData);

module.exports = router;