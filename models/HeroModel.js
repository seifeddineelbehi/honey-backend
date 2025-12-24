// n7outo just il image w les paramètres mt3 il hero section +is_active ou non just une seul est active
const mongoose = require('mongoose');
const heroSchema = new mongoose.Schema({
  titre: {
    type: String,
    required: [true, 'Le titre est requis'],
    trim: true,
    maxlength: [100, 'Le titre ne peut pas dépasser 100 caractères']
  },
  image_url: {
    type: String,
    required: [true, 'L\'image est requise'],
    trim: true
  },
  is_active: {
    type: Boolean,
    default: false
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'La description ne peut pas dépasser 500 caractères'],
    default: ''
  },
  button_text: {
    type: String,
    trim: true,
    maxlength: [50, 'Le texte du bouton ne peut pas dépasser 50 caractères']
  },
  slug: {
    type: String,
    trim: true,
    maxlength: [50, 'Le texte du slug ne peut pas dépasser 50 caractères']
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Index
heroSchema.index({ is_active: 1 });

// ✅ Middleware pour s'assurer qu'un seul Hero peut être actif
heroSchema.pre('save', async function(next) {
  if (this.is_active) {
    // Désactiver tous les autres héros
    await this.constructor.updateMany(
      { _id: { $ne: this._id } },
      { is_active: false }
    );
  }
  next();
});

// Méthodes statiques
heroSchema.statics.setActive = async function(heroId) {
  // Désactiver tous
  await this.updateMany({}, { is_active: false });
  // Activer celui sélectionné
  return await this.findByIdAndUpdate(
    heroId,
    { is_active: true },
    { new: true, runValidators: true }
  );
};

heroSchema.statics.getActive = function() {
  return this.findOne({ is_active: true });
};

heroSchema.statics.findAll = function() {
  return this.find().sort('order');
};

// Méthodes d'instance
heroSchema.methods.canBeDeleted = function() {
  if (this.is_active) {
    throw new Error('Impossible de supprimer le hero actif. Activez d\'abord un autre hero.');
  }
  return true;
};

module.exports = mongoose.model('Hero', heroSchema);