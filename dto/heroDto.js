class HeroDto {
  constructor(hero) {
    if (!hero) return null;
    
    this._id = hero._id;
    this.titre = hero.titre;
    this.slug = hero.slug;
    this.image_url = hero.image_url;
    this.description = hero.description;
    this.button_text = hero.button_text;
    this.button_link = hero.button_link;
    this.is_active = hero.is_active;
    this.createdAt = hero.createdAt;
    this.updatedAt = hero.updatedAt;
  }
}

class HeroListDto {
  constructor(heroes) {
    this.count = heroes.length;
    this.heroes = heroes.map(hero => new HeroDto(hero));
  }
}

class CreateHeroDto {
  constructor(data) {
    this.titre = data.titre;
    this.slug = data.slug;
    this.image_url = data.image_url;
    this.description = data.description || '';
    this.button_text = data.button_text || '';
    this.button_link = data.button_link || '';
    this.is_active = data.is_active !== undefined ? data.is_active : true;
  }
}

class UpdateHeroDto {
  constructor(data) {
    if (data.titre !== undefined) this.titre = data.titre;
    if (data.slug !== undefined) this.slug = data.slug;
    if (data.image_url !== undefined) this.image_url = data.image_url;
    if (data.description !== undefined) this.description = data.description;
    if (data.button_text !== undefined) this.button_text = data.button_text;
    if (data.button_link !== undefined) this.button_link = data.button_link;
    if (data.is_active !== undefined) this.is_active = data.is_active;
  }
}

module.exports = {
  HeroDto,
  HeroListDto,
  CreateHeroDto,
  UpdateHeroDto
};