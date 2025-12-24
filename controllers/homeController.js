const homeService = require('../services/homeService');

/**
 * @desc    Get all data for home page
 * @route   GET /api/home
 * @access  Public
 */
exports.getHomePageData = async (req, res) => {
  try {
    const homeData = await homeService.getHomePageData();

    res.status(200).json({
      success: true,
      data: homeData
    });
  } catch (error) {
    console.error('Error in getHomePageData controller:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching home page data',
      error: error.message
    });
  }
};