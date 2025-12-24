const Hero = require('../models/HeroModel');
const { 
  HeroDto, 
  HeroListDto, 
  CreateHeroDto, 
  UpdateHeroDto 
} = require('../dto/heroDto');
const { addPresignedUrlToHero, addPresignedUrlToHeroes } = require('../middleware/upload');

class HeroService {
  /**
   * Get all heroes
   * @returns {Promise<HeroListDto>}
   */
  async getAllHeroes() {
    try {
      const heroes = await Hero.find().sort('-createdAt').lean();
      
      // Add presigned URLs
      const heroesWithUrls = await addPresignedUrlToHeroes(heroes);
      
      return new HeroListDto(heroesWithUrls);
    } catch (error) {
      throw new Error(`Error fetching heroes: ${error.message}`);
    }
  }

  /**
   * Get active hero
   * @returns {Promise<HeroDto|null>}
   */
  async getActiveHero() {
    try {
      const hero = await Hero.findOne({ is_active: true }).sort('-createdAt').lean();
      
      if (!hero) return null;
      
      // Add presigned URL
      const heroWithUrl = await addPresignedUrlToHero(hero);
      
      return new HeroDto(heroWithUrl);
    } catch (error) {
      throw new Error(`Error fetching active hero: ${error.message}`);
    }
  }

  /**
   * Get hero by ID
   * @param {string} id - Hero ID
   * @returns {Promise<HeroDto|null>}
   */
  async getHeroById(id) {
    try {
      const hero = await Hero.findById(id).lean();
      
      if (!hero) return null;
      
      // Add presigned URL
      const heroWithUrl = await addPresignedUrlToHero(hero);
      
      return new HeroDto(heroWithUrl);
    } catch (error) {
      throw new Error(`Error fetching hero by ID: ${error.message}`);
    }
  }

  /**
   * Get hero by slug
   * @param {string} slug - Hero slug
   * @returns {Promise<HeroDto|null>}
   */
  async getHeroBySlug(slug) {
    try {
      const hero = await Hero.findOne({ slug }).lean();
      
      if (!hero) return null;
      
      // Add presigned URL
      const heroWithUrl = await addPresignedUrlToHero(hero);
      
      return new HeroDto(heroWithUrl);
    } catch (error) {
      throw new Error(`Error fetching hero by slug: ${error.message}`);
    }
  }
  
  /**
   * Check if hero exists
   * @param {string} id - Hero ID
   * @returns {Promise<boolean>}
   */
  async heroExists(id) {
    try {
      const count = await Hero.countDocuments({ _id: id });
      return count > 0;
    } catch (error) {
      return false;
    }
  }
}

module.exports = new HeroService();