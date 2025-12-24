// middleware/upload.js
const multer = require("multer");
const sharp = require("sharp");
const {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const path = require("path");
const crypto = require("crypto");

// Configuration S3
const s3Client = new S3Client({
  region: process.env.BUCKET_REGION,
  credentials: {
    accessKeyId: process.env.ACCESS_KEY,
    secretAccessKey: process.env.SECRET_ACCESS_KEY,
  },
});

const BUCKET_NAME = process.env.BUCKET_NAME;

// Configuration du stockage en mémoire (pour traitement avant S3)
const storage = multer.memoryStorage();

// Filtre pour valider les types de fichiers
const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/gif",
    "image/webp",
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new Error(
        "Type de fichier non autorisé. Utilisez: JPEG, PNG, GIF ou WebP"
      ),
      false
    );
  }
};

// Configuration multer
const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024, // 5MB par défaut
    files: 10, // Maximum 10 fichiers
  },
  fileFilter: fileFilter,
});

// Fonction pour générer un nom de fichier unique
const generateUniqueFilename = (originalName) => {
  const uniqueSuffix = Date.now() + "-" + crypto.randomBytes(8).toString("hex");
  const nameWithoutExt = path.parse(originalName).name;
  return `uploads/products/${nameWithoutExt}-${uniqueSuffix}.webp`;
};

// Fonction pour optimiser une image jusqu'à ce qu'elle soit sous 100KB
const optimizeImageUnder100KB = async (buffer) => {
  const maxSize = 100 * 1024; // 100KB en bytes
  let quality = 85;
  let width = null;
  let height = null;

  // Obtenir les dimensions originales
  const metadata = await sharp(buffer).metadata();
  const originalWidth = metadata.width;
  const originalHeight = metadata.height;

  while (quality > 10) {
    try {
      let sharpInstance = sharp(buffer);

      // Réduire les dimensions si nécessaire (en gardant le ratio)
      if (width && height) {
        sharpInstance = sharpInstance.resize(width, height, {
          fit: "inside",
          withoutEnlargement: false,
        });
      }

      // Optimiser en WebP
      const optimizedBuffer = await sharpInstance
        .webp({ quality: quality })
        .toBuffer();

      // Vérifier la taille
      if (optimizedBuffer.length <= maxSize) {
        return optimizedBuffer;
      }

      // Si toujours trop gros, réduire la qualité
      quality -= 5;

      // Si la qualité devient trop basse, commencer à réduire les dimensions
      if (quality <= 50 && !width) {
        const reductionFactor = 0.9;
        width = Math.round(originalWidth * reductionFactor);
        height = Math.round(originalHeight * reductionFactor);
        quality = 75; // Remonter un peu la qualité quand on réduit les dimensions
      } else if (width) {
        // Continuer à réduire les dimensions
        width = Math.round(width * 0.9);
        height = Math.round(height * 0.9);
      }
    } catch (error) {
      console.error("Erreur lors de l'optimisation:", error);
      throw error;
    }
  }

  throw new Error("Impossible d'optimiser l'image sous 100KB");
};

// Fonction pour uploader vers S3
const uploadToS3 = async (buffer, key, contentType = "image/webp") => {
  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
    Body: buffer,
    ContentType: contentType,
  });

  await s3Client.send(command);

  // Retourner juste la clé, pas l'URL complète
  return key;
};

// Fonction pour générer une URL présignée pour lecture
const getPresignedUrl = async (key, expiresIn = 3600) => {
  if (!key) return null;

  // Remove leading slash if present (S3 keys don't use leading slashes)
  const s3Key = key.startsWith("/") ? key.substring(1) : key;

  const command = new GetObjectCommand({
    Bucket: BUCKET_NAME,
    Key: s3Key,
  });

  const url = await getSignedUrl(s3Client, command, { expiresIn });
  return url;
};

// Fonction pour générer des URLs présignées pour plusieurs clés
const getPresignedUrls = async (keys, expiresIn = 3600) => {
  if (!keys || keys.length === 0) return [];

  const urls = await Promise.all(
    keys.map((key) => getPresignedUrl(key, expiresIn))
  );

  return urls;
};

// Fonction pour ajouter des URLs présignées aux images d'un produit
const addPresignedUrlsToProduct = async (product, expiresIn = 3600) => {
  if (!product || !product.variants || product.variants.length === 0) {
    return product;
  }

  // Convertir en objet plain si c'est un document Mongoose
  const productObj = product.toObject ? product.toObject() : { ...product };

  // Générer les URLs présignées pour chaque variant et ses images
  productObj.variants = await Promise.all(
    productObj.variants.map(async (variant) => {
      if (!variant.imgs || variant.imgs.length === 0) {
        return variant;
      }

      // Générer les URLs présignées pour chaque image du variant
      const imgsWithUrls = await Promise.all(
        variant.imgs.map(async (img) => {
          const presignedUrl = await getPresignedUrl(img.url, expiresIn);
          return {
            ...img,
            url: presignedUrl, // Remplacer par l'URL présignée
          };
        })
      );

      return {
        ...variant,
        imgs: imgsWithUrls,
      };
    })
  );

  return productObj;
};

// Fonction pour ajouter des URLs présignées à plusieurs produits
const addPresignedUrlsToProducts = async (products, expiresIn = 3600) => {
  if (!products || products.length === 0) return products;

  return Promise.all(
    products.map((product) => addPresignedUrlsToProduct(product, expiresIn))
  );
};

// Middleware pour optimiser les images et les uploader vers S3
const resizeImages = async (req, res, next) => {
  const files = req.files || (req.file ? [req.file] : []);

  if (!files || files.length === 0) {
    return next();
  }

  try {
    const processedFiles = [];

    for (const file of files) {
      try {
        const optimizedBuffer = await optimizeImageUnder100KB(file.buffer);
        const s3Key = generateUniqueFilename(file.originalname);
        await uploadToS3(optimizedBuffer, s3Key);

        processedFiles.push({
          originalName: file.originalname,
          filename: path.basename(s3Key),
          key: s3Key,
          url: "/" + s3Key,
        });
      } catch (error) {
        console.error(
          `Erreur lors de l'optimisation de ${file.originalname}:`,
          error
        );
        throw new Error(
          `Impossible d'optimiser l'image ${file.originalname}: ${error.message}`
        );
      }
    }

    req.processedFiles = processedFiles;
    next();
  } catch (error) {
    console.error("Erreur lors du traitement des images:", error);

    // Si certaines images ont été uploadées, les supprimer
    if (req.processedFiles && req.processedFiles.length > 0) {
      for (const file of req.processedFiles) {
        try {
          await deleteFromS3(file.key);
        } catch (deleteError) {
          console.error("Erreur lors de la suppression:", deleteError);
        }
      }
    }

    res.status(500).json({
      success: false,
      message: error.message || "Erreur lors du traitement des images",
    });
  }
};

/**
 * Add presigned URLs to a pack and its products
 */
const addPresignedUrlsToPack = async (pack, expiresIn = 3600) => {
  if (!pack) return pack;

  // Convert to plain object if Mongoose document
  const packObj = pack.toObject ? pack.toObject() : { ...pack };

  // 1. Handle pack's own image_url array
  if (packObj.image_url && packObj.image_url.length > 0) {
    packObj.image_url = await Promise.all(
      packObj.image_url.map(async (img) => {
        const presignedUrl = await getPresignedUrl(img.url, expiresIn);
        return {
          ...img,
          key: img.url,
          url: presignedUrl,
        };
      })
    );
  }

  // 2. Handle products inside the pack
  if (packObj.products && packObj.products.length > 0) {
    packObj.products = await Promise.all(
      packObj.products.map(async (item) => {
        if (item.product) {
          const productWithUrls = await addPresignedUrlsToProduct(
            item.product,
            expiresIn
          );
          return {
            ...item,
            product: productWithUrls,
          };
        }
        return item;
      })
    );
  }

  return packObj;
};

/**
 * Add presigned URLs to multiple packs
 */
const addPresignedUrlsToPacks = async (packs, expiresIn = 3600) => {
  if (!packs || packs.length === 0) return packs;

  return Promise.all(
    packs.map((pack) => addPresignedUrlsToPack(pack, expiresIn))
  );
};

const addPresignedUrlToHero = async (hero, expiresIn = 3600) => {
  if (!hero) return hero;

  // Convert to plain object if Mongoose document
  const heroObj = hero.toObject ? hero.toObject() : { ...hero };

  // Handle hero's image_url
  if (heroObj.image_url) {
    heroObj.image_url = await getPresignedUrl(heroObj.image_url, expiresIn);
  }

  return heroObj;
};

/**
 * Add presigned URLs to multiple heroes
 */
const addPresignedUrlToHeroes = async (heroes, expiresIn = 3600) => {
  if (!heroes || heroes.length === 0) return heroes;

  return Promise.all(
    heroes.map((hero) => addPresignedUrlToHero(hero, expiresIn))
  );
};

const addPresignedUrlToCategory = async (category, expiresIn = 3600) => {
  if (!category) return category;

  const categoryObj = category.toObject ? category.toObject() : { ...category };

  if (categoryObj.image_url) {
    categoryObj.image_url = await getPresignedUrl(
      categoryObj.image_url,
      expiresIn
    );
  }

  return categoryObj;
};

const addPresignedUrlToPackBanner = async (packBanner, expiresIn = 3600) => {
  if (!packBanner) return packBanner;

  // Convert to plain object if Mongoose document
  const packBannerObj = packBanner.toObject
    ? packBanner.toObject()
    : { ...packBanner };

  // Handle pack banner's image_url
  if (packBannerObj.image_url) {
    packBannerObj.image_url = await getPresignedUrl(
      packBannerObj.image_url,
      expiresIn
    );
  }

  return packBannerObj;
};

/**
 * Add presigned URLs to multiple pack banners
 */
const addPresignedUrlToPackBanners = async (packBanners, expiresIn = 3600) => {
  if (!packBanners || packBanners.length === 0) return packBanners;

  return Promise.all(
    packBanners.map((packBanner) =>
      addPresignedUrlToPackBanner(packBanner, expiresIn)
    )
  );
};

/**
 * Add presigned URLs to multiple categories
 */
const addPresignedUrlToCategories = async (categories, expiresIn = 3600) => {
  if (!categories || categories.length === 0) return categories;

  return Promise.all(
    categories.map((category) => addPresignedUrlToCategory(category, expiresIn))
  );
};

const addPresignedUrlToReview = async (review, expiresIn = 3600) => {
  if (!review) return review;

  // Convert to plain object if Mongoose document
  const reviewObj = review.toObject ? review.toObject() : { ...review };

  // Handle review's image
  if (reviewObj.image && reviewObj.image.url) {
    reviewObj.image.url = await getPresignedUrl(reviewObj.image.url, expiresIn);
  }

  return reviewObj;
};

/**
 * Add presigned URLs to multiple reviews
 */
const addPresignedUrlToReviews = async (reviews, expiresIn = 3600) => {
  if (!reviews || reviews.length === 0) return reviews;

  return Promise.all(
    reviews.map((review) => addPresignedUrlToReview(review, expiresIn))
  );
};

// Fonction pour supprimer un fichier de S3
const deleteFromS3 = async (key) => {
  // Si c'est une URL complète, extraire la clé
  if (key && key.startsWith("http")) {
    try {
      const url = new URL(key);
      key = url.pathname.substring(1);
    } catch (e) {
      // Pas une URL valide, utiliser comme clé
    }
  }

  if (!key) return;

  const command = new DeleteObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
  });

  await s3Client.send(command);
};

// Middleware pour supprimer les anciennes images de S3
const deleteImages = async (imageUrls) => {
  if (!imageUrls || imageUrls.length === 0) return;

  for (const imageUrl of imageUrls) {
    try {
      await deleteFromS3(imageUrl);
      console.log(`Image supprimée de S3: ${imageUrl}`);
    } catch (error) {
      if (error.name !== "NoSuchKey") {
        console.error(
          `Erreur suppression image S3 ${imageUrl}:`,
          error.message
        );
      }
    }
  }
};

// Middleware de gestion d'erreurs pour multer
const handleUploadError = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        success: false,
        message: "Fichier trop volumineux. Taille maximum: 5MB",
      });
    }
    if (error.code === "LIMIT_FILE_COUNT") {
      return res.status(400).json({
        success: false,
        message: "Trop de fichiers. Maximum: 10 images",
      });
    }
  }

  if (error.message.includes("Type de fichier non autorisé")) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  if (error.message.includes("Impossible d'optimiser")) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  next(error);
};

module.exports = {
  upload: upload.array("images", 10), // Default: pour les uploads simples (backward compatible)
  uploadAny: upload.any(), // NEW: For dynamic field names like images[0], images[1]
  uploadSingle: upload.single("image"), // Pour une seule image
  resizeImages,
  deleteImages,
  handleUploadError,
  getPresignedUrl,
  getPresignedUrls,
  addPresignedUrlsToProduct,
  addPresignedUrlsToProducts,
  addPresignedUrlsToPack,
  addPresignedUrlsToPacks,
  addPresignedUrlToHero,
  addPresignedUrlToHeroes,
  addPresignedUrlToCategory,
  addPresignedUrlToCategories,
  addPresignedUrlToPackBanner,
  addPresignedUrlToPackBanners,
  addPresignedUrlToReview,
  addPresignedUrlToReviews,
};
