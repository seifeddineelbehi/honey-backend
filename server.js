require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const morgan = require("morgan");
const passport = require("./config/passport");
const path = require("path");
const cookieParser = require("cookie-parser");
const app = express();
const fs = require("fs");
app.use(passport.initialize());
// ==========================================
// MIDDLEWARE
// ==========================================

// CORS - Autoriser les requêtes cross-origin
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:3000",
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Parser JSON
app.use(express.json());
app.use(cookieParser(process.env.COOKIE_SECRET));
// Parser les données URL-encoded
app.use(express.urlencoded({ extended: true }));

// Logger HTTP en mode développement
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}
const uploadsDir = path.join(__dirname, "public", "uploads");
console.log("Configuration des fichiers statiques depuis:", uploadsDir);

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const productsDir = path.join(uploadsDir, "products");
if (!fs.existsSync(productsDir)) {
  fs.mkdirSync(productsDir, { recursive: true });
}
// ==========================================
// CONNEXION À MONGODB
// ==========================================

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("✅ Connecté à MongoDB avec succès");
    console.log(`📦 Base de données: ${mongoose.connection.name}`);
  })
  .catch((err) => {
    console.error("❌ Erreur de connexion MongoDB:", err.message);
    process.exit(1);
  });

// Gestion des événements MongoDB
mongoose.connection.on("error", (err) => {
  console.error("❌ Erreur MongoDB:", err);
});

mongoose.connection.on("disconnected", () => {
  console.log("⚠️  Déconnecté de MongoDB");
});

// ==========================================
// ROUTES
// ==========================================
// Import des routes
const userRoutes = require("./routes/userRoutes");
const productRoutes = require("./routes/productRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const homeRoutes = require("./routes/homeRoutes");
const packRoutes = require("./routes/packRoutes");
const subcategoryRoutes = require("./routes/subCategoryRoutes");
const searchRoutes = require("./routes/searchRoutes");
const adminRoutes = require("./routes/adminRoutes");
const orderRoutes = require("./routes/orderRoutes");
const cartRoutes = require("./routes/cartRoutes");
const packBannerRoutes = require("./routes/packBannerRoutes");

// API Routes
app.use("/api/users", userRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/subcategories", subcategoryRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/orders", orderRoutes);
app.use("/uploads", express.static(uploadsDir));
app.use("/api/packs", packRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/pack-banner", packBannerRoutes);
app.use("/api", homeRoutes);

// ==========================================
// GESTION DES ERREURS
// ==========================================

// Gestion des routes non trouvées (404)
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route non trouvée: ${req.method} ${req.originalUrl}`,
  });
});

// Gestion globale des erreurs (500)
app.use((err, req, res, next) => {
  console.error("❌ Erreur:", err.stack);

  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Erreur serveur interne",
    ...(process.env.NODE_ENV === "development" && {
      stack: err.stack,
      error: err,
    }),
  });
});

// ==========================================
// DÉMARRAGE DU SERVEUR
// ==========================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log("========================================");
  console.log(`🚀 Serveur démarré sur le port ${PORT}`);
  console.log(`📍 Mode: ${process.env.NODE_ENV || "development"}`);
  console.log(`🌐 URL: http://localhost:${PORT}`);
  console.log(`📚 Documentation: http://localhost:${PORT}`);
  console.log("========================================");
});

// Gestion de la fermeture propre
process.on("SIGTERM", () => {
  console.log("👋 SIGTERM reçu. Fermeture du serveur...");
  mongoose.connection.close();
  process.exit(0);
});

process.on("SIGINT", () => {
  console.log("\n👋 SIGINT reçu. Fermeture du serveur...");
  mongoose.connection.close();
  process.exit(0);
});

module.exports = app;
