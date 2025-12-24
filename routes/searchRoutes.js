const express = require('express');
const router = express.Router();
const { getSearchSuggestions } = require('../controllers/searchController');

// Route unique pour les suggestions
router.get('/suggestions', getSearchSuggestions);

module.exports = router;