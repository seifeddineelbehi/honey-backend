const mongoose = require('mongoose');
const slugPlugin = require('../utils/plugins/slugPlugin');

const categorySchema = new mongoose.Schema({
  titre: {
    type: String,
    required: [true, 'Le titre est requis'],
    trim: true,
    unique: true,
    maxlength: [100, 'Le titre ne peut pas dépasser 100 caractères']
  },
  // ❌ Retirer la définition de slug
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
categorySchema.plugin(slugPlugin, {
  source: 'titre',
  slugField: 'slug',
  unique: true,
  permanent: true,      // Le slug ne change jamais après création
  update: false
});

// Index
categorySchema.index({ status: 1 });
categorySchema.index({ order: 1 });

// Virtual
categorySchema.virtual('subcategories', {
  ref: 'SubCategory',
  localField: '_id',
  foreignField: 'category'
});



// Méthodes statiques
categorySchema.statics.findActive = function() {
  return this.find({ status: true }).sort('order');
};

categorySchema.statics.findBySlug = function(slug) {
  return this.findOne({ slug: slug.toLowerCase() });
};

// Méthodes d'instance
categorySchema.methods.updateProductsCount = async function() {
  const SubCategory = mongoose.model('SubCategory');
  const subcategories = await SubCategory.find({ category: this._id }).select('products_count');
  const count = subcategories.reduce((total, sub) => total + (sub.products_count || 0), 0);
  this.products_count = count;
  await this.save();
  return count;
};

categorySchema.methods.canBeDeleted = async function() {
  const SubCategory = mongoose.model('SubCategory');
  const subcategories = await SubCategory.find({ category: this._id }).select('products_count');
  const hasProducts = subcategories.some(sub => sub.products_count > 0);
  return !hasProducts;
};

categorySchema.methods.getProducts = async function(options = {}) {
  const SubCategory = mongoose.model('SubCategory');
  const Product = mongoose.model('Product');
  const subcategories = await SubCategory.find({ category: this._id }).select('_id');
  const subcategoryIds = subcategories.map(sub => sub._id);
  
  let query = Product.find({ subcategory: { $in: subcategoryIds } });
  if (options.limit) query = query.limit(options.limit);
  if (options.sort) query = query.sort(options.sort);
  if (options.select) query = query.select(options.select);
  
  return await query;
};

module.exports = mongoose.model('Category', categorySchema);