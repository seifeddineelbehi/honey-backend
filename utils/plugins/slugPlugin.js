const slugify = require('slugify');

/**
 * Plugin Mongoose pour générer automatiquement des slugs uniques
 * @param {Object} schema - Le schéma Mongoose
 * @param {Object} options - Options de configuration
 */
const slugPlugin = (schema, options = {}) => {
  const {
    source = 'titre',           // Champ source pour le slug
    slugField = 'slug',         // Nom du champ slug
    unique = true,              // Slug unique
    permanent = false,          // Le slug ne change jamais après création
    update = true               // Mettre à jour le slug si le source change
  } = options;

  // S'assurer que le champ slug existe dans le schéma
  if (!schema.path(slugField)) {
    const slugSchemaField = {
      type: String,
      lowercase: true,
      trim: true
    };
    
    if (unique) {
      slugSchemaField.unique = true;
    }
    
    schema.add({ [slugField]: slugSchemaField });
  }

  /**
   * Génère un slug à partir du texte
   */
  const generateSlug = (text) => {
    if (!text) return '';
    
    return slugify(text, {
      lower: true,
      strict: true,
      locale: 'fr',
      remove: /[*+~.()'"!:@]/g
    });
  };

  /**
   * Génère un slug unique en ajoutant un suffixe si nécessaire
   */
  const generateUniqueSlug = async function(sourceText, excludeId = null) {
    let baseSlug = generateSlug(sourceText);
    
    if (!baseSlug) {
      throw new Error(`Impossible de générer un slug à partir de: ${sourceText}`);
    }
    
    if (!unique) {
      return baseSlug;
    }

    let slug = baseSlug;
    let counter = 1;

    // Vérifier l'unicité
    while (true) {
      const query = { [slugField]: slug };
      
      if (excludeId) {
        query._id = { $ne: excludeId };
      }

      const existing = await this.findOne(query).select('_id').lean();

      if (!existing) {
        break;
      }

      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    return slug;
  };

  // Ajouter la méthode statique
  schema.statics.generateUniqueSlug = generateUniqueSlug;

  /**
   * Middleware pre-save
   */
  schema.pre('save', async function(next) {
    try {
      // Si permanent et le document existe déjà avec un slug, ne rien faire
      if (permanent && !this.isNew && this[slugField]) {
        return next();
      }

      // Générer le slug si nécessaire
      const shouldGenerate = 
        this.isNew || 
        (update && this.isModified(source)) || 
        !this[slugField];

      if (shouldGenerate) {
        const sourceValue = this[source];
        
        if (!sourceValue) {
          return next(new Error(`Le champ "${source}" est requis pour générer un slug`));
        }

        this[slugField] = await this.constructor.generateUniqueSlug(
          sourceValue,
          this._id
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  });

  /**
   * Middleware pre-findOneAndUpdate
   */
  schema.pre('findOneAndUpdate', async function(next) {
    try {
      const update = this.getUpdate();
      
      // Si permanent, empêcher la modification manuelle du slug
      if (permanent) {
        if (update[slugField]) delete update[slugField];
        if (update.$set && update.$set[slugField]) delete update.$set[slugField];
      }

      // Vérifier si le champ source est modifié
      const newSourceValue = update[source] || (update.$set && update.$set[source]);
      
      if (newSourceValue && update) {
        const docToUpdate = await this.model.findOne(this.getQuery()).select(`${slugField} _id`).lean();
        
        if (docToUpdate) {
          // Si permanent et le slug existe, ne pas le modifier
          if (permanent && docToUpdate[slugField]) {
            return next();
          }

          const newSlug = await this.model.generateUniqueSlug(
            newSourceValue,
            docToUpdate._id
          );

          if (update.$set) {
            update.$set[slugField] = newSlug;
          } else {
            this.setUpdate({ ...update, [slugField]: newSlug });
          }
        }
      }

      next();
    } catch (error) {
      next(error);
    }
  });

  /**
   * Middleware pre-updateOne
   */
  schema.pre('updateOne', async function(next) {
    try {
      const update = this.getUpdate();
      
      if (permanent) {
        if (update[slugField]) delete update[slugField];
        if (update.$set && update.$set[slugField]) delete update.$set[slugField];
      }

      const newSourceValue = update[source] || (update.$set && update.$set[source]);
      
      if (newSourceValue && update) {
        const docToUpdate = await this.model.findOne(this.getQuery()).select(`${slugField} _id`).lean();
        
        if (docToUpdate) {
          if (permanent && docToUpdate[slugField]) {
            return next();
          }

          const newSlug = await this.model.generateUniqueSlug(
            newSourceValue,
            docToUpdate._id
          );

          if (update.$set) {
            update.$set[slugField] = newSlug;
          } else {
            this.setUpdate({ ...update, [slugField]: newSlug });
          }
        }
      }

      next();
    } catch (error) {
      next(error);
    }
  });

  // Ajouter un index sur le slug si unique
  if (unique) {
    schema.index({ [slugField]: 1 });
  }
};

module.exports = slugPlugin;