const mongoose = require('mongoose');
const slugPlugin = require('../utils/plugins/slugPlugin');

const subCategorySchema = new mongoose.Schema({
  titre: {
    type: String,
    required: [true, 'Le titre est requis'],
    trim: true,
    maxlength: [100, 'Le titre ne peut pas dépasser 100 caractères']
  },
  // ❌ Retirer la définition de slug
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: [true, 'La catégorie parente est requise']
  },
  image_url: {
    type: String,
    required: [true, 'L\'image est requise'],
    trim: true
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'La description ne peut pas dépasser 500 caractères'],
    default: ''
  },
  status: { type: Boolean, default: true },
  order: {
    type: Number,
    default: 0,
    min: [0, 'L\'ordre ne peut pas être négatif']
  },
  products_count: { type: Number, default: 0, min: 0 }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// ✅ Appliquer le plugin slug
subCategorySchema.plugin(slugPlugin, {
  source: 'titre',
  slugField: 'slug',
  unique: true,
  permanent: true,
  update: false
});

// Index
subCategorySchema.index({ category: 1, status: 1 });
subCategorySchema.index({ order: 1 });

// Virtual
subCategorySchema.virtual('products', {
  ref: 'Product',
  localField: '_id',
  foreignField: 'subcategory'
});

// Méthodes statiques
subCategorySchema.statics.findByCategory = function(categoryId, activeOnly = true) {
  const filter = { category: categoryId };
  if (activeOnly) filter.status = true;
  return this.find(filter).populate('category', 'titre slug').sort('order');
};

subCategorySchema.statics.findActive = function() {
  return this.find({ status: true }).populate('category', 'titre slug').sort('order');
};

// Méthodes d'instance
subCategorySchema.methods.updateProductsCount = async function() {
  const Product = mongoose.model('Product');
  const count = await Product.countDocuments({ subcategory: this._id });
  this.products_count = count;
  await this.save();
  return count;
};

subCategorySchema.methods.canBeDeleted = async function() {
  const Product = mongoose.model('Product');
  const productsCount = await Product.countDocuments({ subcategory: this._id });
  return productsCount === 0;
};

module.exports = mongoose.model('SubCategory', subCategorySchema);