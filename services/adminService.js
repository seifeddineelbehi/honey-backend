const Admin = require("../models/AdminModel");
const Product = require("../models/ProductModel");
const Pack = require("../models/PackModel");
const Category = require("../models/CategoryModel");
const Review = require("../models/ReviewModel");
const User = require("../models/UserModel");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const tokenUtils = require("../utils/tokenUtils");
const Hero = require("../models/HeroModel");
const emailService = require("./emailService");
const ErrorResponseDTO = require("../dto/ErrorResponseDTO");
const {
  CategoryDTO,
  CategoryListDTO,
  CategoryWithProductsDTO,
} = require("../dto/CategoryDTO");
const {
  ProductResponseDTO,
  ProductListResponseDTO,
} = require("../dto/ProductDTOs");
const {
  deleteImages,
  addPresignedUrlToCategory,
  addPresignedUrlToCategories,
  addPresignedUrlToHero,
  addPresignedUrlToHeroes,
  addPresignedUrlsToPack,
  addPresignedUrlsToPacks,
  addPresignedUrlsToProduct,
  addPresignedUrlsToProducts,
} = require("../middleware/upload");
const {
  UpdateHeroDto,
  CreateHeroDto,
  HeroListDto,
  HeroDto,
} = require("../dto/heroDto");
const {
  AdminResponseDTO,
  AdminAuthResponseDTO,
  AdminListItemDTO,
  AdminListResponseDTO,
  ActivityLogDTO,
  AdminActivityLogsResponseDTO,
  AdminProfileDTO,
  AdminProfileResponseDTO,
  RegisterAdminRequestDTO,
  RegisterAdminResponseDTO,

  DashboardStatsDTO,
  DashboardStatsResponseDTO,

  PendingReviewDTO,
  FlaggedReviewDTO,
  PendingReviewsResponseDTO,
  FlaggedReviewsResponseDTO,
} = require("../dto/AdminDTOs");

const {
  PackResponseDTO,
  PackListResponseDTO,
  PackCreatedResponseDTO,
  PackUpdatedResponseDTO,
  PackDeletedResponseDTO,
  PackStatusToggleResponseDTO,
  PackFeaturedToggleResponseDTO,
} = require("../dto/PackDTOs");

class AdminService {
  // ========== AUTHENTICATION ==========
  async registerAdmin(registerData, userAgent, ipAddress) {
    try {
      // Verify registration code
      const isValidCode = this._verifyRegistrationCode(
        registerData.registrationCode
      );

      if (!isValidCode) {
        throw new ErrorResponseDTO("Invalid registration code", 403);
      }

      // Check if email already exists
      const existingAdmin = await Admin.findOne({
        email: registerData.email.toLowerCase(),
      });

      if (existingAdmin) {
        throw new ErrorResponseDTO("Email already registered", 422, [
          {
            field: "email",
            message: "An account with this email already exists",
          },
        ]);
      }

      // Check if this is the first admin (will be super_admin)
      const adminCount = await Admin.countDocuments();
      const role = adminCount === 0 ? "super_admin" : "moderator";

      // Hash password
      const salt = await bcrypt.genSalt(12);
      const hashedPassword = await bcrypt.hash(registerData.password, salt);

      // Create new admin
      const newAdmin = new Admin({
        email: registerData.email.toLowerCase(),
        password: hashedPassword,
        firstName: registerData.firstName,
        lastName: registerData.lastName,
        role: role,
        isActive: true,
      });
      newAdmin.logActivity(
        "account_created",
        "Admin account registered",
        ipAddress,
        userAgent
      );

      await newAdmin.save();

      return {
        admin: newAdmin,
        response: new RegisterAdminResponseDTO(newAdmin),
      };
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }

      if (error.name === "ValidationError") {
        const validationErrors = Object.values(error.errors).map((err) => ({
          field: err.path,
          message: err.message,
        }));
        throw new ErrorResponseDTO("Validation failed", 400, validationErrors);
      }

      console.error("Admin registration error:", error);
      throw new ErrorResponseDTO("An error occurred during registration", 500);
    }
  }
  _verifyRegistrationCode(code) {
    const VALID_REGISTRATION_CODE =
      process.env.ADMIN_REGISTRATION_CODE || "ADMIN2025REGISTE";

    // In production, you might want to:
    // 1. Use a database of valid codes
    // 2. Generate time-limited codes
    // 3. Allow codes to be used only once
    // 4. Hash the codes for security

    // For now, we'll use a simple comparison
    // In production, use crypto.timingSafeEqual to prevent timing attacks
    const validCodeHash = crypto
      .createHash("sha256")
      .update(VALID_REGISTRATION_CODE)
      .digest("hex");

    const providedCodeHash = crypto
      .createHash("sha256")
      .update(code)
      .digest("hex");

    return validCodeHash === providedCodeHash;
  }

  generateRegistrationCode() {
    return crypto.randomBytes(8).toString("hex").toUpperCase();
  }

  async login(loginDTO, userAgent, ipAddress) {
    try {
      // Fix: Should be .select() chained, not ()()
      const admin = await Admin.findOne({ email: loginDTO.email }).select(
        "+password +activityLogs +refreshTokens"
      );

      if (!admin) {
        throw new ErrorResponseDTO("Invalid credentials", 401);
      }

      if (admin.isLocked) {
        const lockTimeRemaining = Math.ceil(
          (admin.lockUntil - Date.now()) / 1000 / 60
        );
        throw new ErrorResponseDTO(
          `Account is locked. Try again in ${lockTimeRemaining} minutes`,
          423,
          { lockUntil: admin.lockUntil }
        );
      }

      if (!admin.isActive) {
        throw new ErrorResponseDTO("Account is deactivated", 403);
      }

      const isPasswordValid = await bcrypt.compare(
        loginDTO.password,
        admin.password
      );

      if (!isPasswordValid) {
        await admin.incLoginAttempts();
        throw new ErrorResponseDTO("Invalid credentials", 401);
      }

      if (admin.failedLoginAttempts > 0) {
        await admin.resetLoginAttempts();
      }

      const accessToken = tokenUtils.generateAccessToken(admin, "admin");
      const refreshToken = tokenUtils.generateRefreshToken(admin, "admin");

      admin.addRefreshToken(refreshToken, userAgent, ipAddress);
      admin.lastLogin = new Date();
      admin.logActivity("login", null, ipAddress, userAgent);
      await admin.save();

      // Remove sensitive fields before returning
      const adminObject = admin.toObject();
      delete adminObject.activityLogs;
      delete adminObject.refreshTokens;
      delete adminObject.password;

      return {
        admin: adminObject,
        accessToken,
        refreshToken,
        response: new AdminAuthResponseDTO(admin, accessToken),
      };
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Admin login error:", error);
      throw new ErrorResponseDTO("An error occurred during login", 500);
    }
  }

  async refreshAccessToken(refreshToken) {
    try {
      let decoded;
      try {
        decoded = tokenUtils.verifyRefreshToken(refreshToken, "admin");
      } catch (error) {
        throw new ErrorResponseDTO("Invalid or expired refresh token", 401);
      }
      console.log("aaaaaaaaaaaaaaaaaaaa");
      const admin = await Admin.findById(decoded.id).select("+refreshTokens");

      if (!admin) {
        throw new ErrorResponseDTO("Admin not found", 401);
      }

      if (!admin.isActive) {
        throw new ErrorResponseDTO("Account is deactivated", 403);
      }

      if (decoded.version !== admin.tokenVersion) {
        throw new ErrorResponseDTO("Token has been revoked", 401);
      }

      if (!admin.hasValidRefreshToken(refreshToken)) {
        throw new ErrorResponseDTO("Invalid or expired refresh token", 401);
      }

      const newAccessToken = tokenUtils.generateAccessToken(admin, "admin");

      return {
        accessToken: newAccessToken,
        expiry: tokenUtils.getAccessTokenExpiry(),
      };
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Admin refresh token error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while refreshing token",
        500
      );
    }
  }

  async logout(adminId, refreshToken) {
    try {
      const admin = await Admin.findById(adminId).select(
        "+activityLogs +refreshTokens"
      );

      if (!admin) {
        throw new ErrorResponseDTO("Admin not found", 404);
      }

      if (refreshToken) {
        admin.removeRefreshToken(refreshToken);
        admin.logActivity("logout");
        await admin.save();
      }

      return { success: true, message: "Logged out successfully" };
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Admin logout error:", error);
      throw new ErrorResponseDTO("An error occurred during logout", 500);
    }
  }

  // ========== ADMIN MANAGEMENT ==========

  async createAdmin(superAdminId, adminData) {
    try {
      const admin = await Admin.findById(superAdminId).select("+activityLogs");

      if (!admin || admin.role !== "super_admin") {
        throw new ErrorResponseDTO("Only super admins can create admins", 403);
      }

      const emailExists = await Admin.findOne({ email: adminData.email });
      if (emailExists) {
        throw new ErrorResponseDTO("Email already exists", 422);
      }

      const salt = await bcrypt.genSalt(12);
      const hashedPassword = await bcrypt.hash(adminData.password, salt);

      const newAdmin = new Admin({
        email: adminData.email,
        password: hashedPassword,
        firstName: adminData.firstName,
        lastName: adminData.lastName,
        role: adminData.role || "moderator",
        createdBy: superAdminId,
      });

      await newAdmin.save();

      admin.logActivity("admin_created", `Created admin: ${newAdmin.email}`);
      await admin.save();

      return new AdminResponseDTO(newAdmin);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Create admin error:", error);
      throw new ErrorResponseDTO("An error occurred while creating admin", 500);
    }
  }

  async getAllAdmins(page = 1, limit = 20, filters = {}) {
    try {
      const query = {};

      if (filters.role) {
        query.role = filters.role;
      }

      if (filters.isActive !== undefined) {
        query.isActive = filters.isActive === "true";
      }

      const skip = (page - 1) * limit;

      const [admins, total] = await Promise.all([
        Admin.find(query)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Admin.countDocuments(query),
      ]);

      return new AdminListResponseDTO(admins, total, page, limit);
    } catch (error) {
      console.error("Get all admins error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while fetching admins",
        500
      );
    }
  }

  async getAdminProfile(adminId) {
    try {
      const admin = await Admin.findById(adminId);

      if (!admin) {
        throw new ErrorResponseDTO("Admin not found", 404);
      }

      return new AdminProfileResponseDTO(admin);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Get admin profile error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while fetching profile",
        500
      );
    }
  }

  async updateAdmin(superAdminId, adminId, updateData) {
    try {
      const superAdmin = await Admin.findById(superAdminId).select(
        "+activityLogs"
      );

      if (!superAdmin || superAdmin.role !== "super_admin") {
        throw new ErrorResponseDTO("Only super admins can update admins", 403);
      }

      const admin = await Admin.findById(adminId);

      if (!admin) {
        throw new ErrorResponseDTO("Admin not found", 404);
      }

      if (updateData.firstName) admin.firstName = updateData.firstName;
      if (updateData.lastName) admin.lastName = updateData.lastName;
      if (updateData.role) admin.role = updateData.role;
      if (updateData.isActive !== undefined)
        admin.isActive = updateData.isActive;

      await admin.save();

      superAdmin.logActivity("admin_updated", `Updated admin: ${admin.email}`);
      await superAdmin.save();

      return new AdminResponseDTO(admin);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Update admin error:", error);
      throw new ErrorResponseDTO("An error occurred while updating admin", 500);
    }
  }

  async deleteAdmin(superAdminId, adminId) {
    try {
      const superAdmin = await Admin.findById(superAdminId).select(
        "+activityLogs"
      );

      if (!superAdmin || superAdmin.role !== "super_admin") {
        throw new ErrorResponseDTO("Only super admins can delete admins", 403);
      }

      if (superAdminId === adminId) {
        throw new ErrorResponseDTO("Cannot delete your own account", 400);
      }

      const admin = await Admin.findById(adminId);

      if (!admin) {
        throw new ErrorResponseDTO("Admin not found", 404);
      }

      await admin.deleteOne();

      superAdmin.logActivity("admin_deleted", `Deleted admin: ${admin.email}`);
      await superAdmin.save();

      return { success: true, message: "Admin deleted successfully" };
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Delete admin error:", error);
      throw new ErrorResponseDTO("An error occurred while deleting admin", 500);
    }
  }

  // ========== PASSWORD MANAGEMENT ==========

  async changePassword(adminId, oldPassword, newPassword, currentRefreshToken) {
    try {
      const admin = await Admin.findById(adminId).select(
        "+password +activityLogs"
      );

      if (!admin) {
        throw new ErrorResponseDTO("Admin not found", 404);
      }

      const isPasswordValid = await bcrypt.compare(oldPassword, admin.password);
      if (!isPasswordValid) {
        throw new ErrorResponseDTO("Old password is incorrect", 401);
      }

      const salt = await bcrypt.genSalt(12);
      admin.password = await bcrypt.hash(newPassword, salt);

      if (currentRefreshToken) {
        const currentToken = admin.refreshTokens.find(
          (t) => t.token === currentRefreshToken && t.expiresAt > new Date()
        );

        admin.tokenVersion += 1;
        admin.refreshTokens = [];

        if (currentToken) {
          admin.refreshTokens.push(currentToken);
        }
      } else {
        admin.invalidateAllTokens();
      }

      admin.logActivity("password_changed");
      await admin.save();

      return {
        success: true,
        message:
          "Password changed successfully. All other devices have been logged out.",
      };
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Change admin password error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while changing password",
        500
      );
    }
  }

  async requestPasswordReset(email) {
    try {
      const admin = await Admin.findOne({ email: email.toLowerCase() });

      if (!admin) {
        return {
          success: true,
          message:
            "If an account exists with this email, a reset code will be sent",
        };
      }

      const resetCode = admin.createPasswordResetCode();
      await admin.save({ validateBeforeSave: false });

      try {
        await emailService.sendPasswordResetCode(admin.email, resetCode);

        return {
          success: true,
          message: "Password reset code sent to your email",
        };
      } catch (error) {
        admin.resetPasswordToken = undefined;
        admin.resetPasswordExpires = undefined;
        await admin.save({ validateBeforeSave: false });

        throw new ErrorResponseDTO(
          "Error sending email. Please try again later",
          500
        );
      }
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Request password reset error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while requesting password reset",
        500
      );
    }
  }

  async resetPassword(code, newPassword) {
    try {
      const admin = await Admin.findByResetCode(code).select("+activityLogs");

      if (!admin) {
        throw new ErrorResponseDTO("Invalid or expired reset code", 400);
      }

      const salt = await bcrypt.genSalt(12);
      admin.password = await bcrypt.hash(newPassword, salt);

      admin.resetPasswordToken = undefined;
      admin.resetPasswordExpires = undefined;
      admin.invalidateAllTokens();
      admin.logActivity("password_reset");

      await admin.save();

      return {
        success: true,
        message:
          "Password reset successfully. Please login with your new password",
      };
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Reset password error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while resetting password",
        500
      );
    }
  }

  // ========== DASHBOARD ==========

  async getDashboardStats() {
    try {
      const [
        totalProducts,
        activeProducts,
        totalUsers,
        activeUsers,
        pendingReviews,
        flaggedReviews,
      ] = await Promise.all([
        Product.countDocuments(),
        Product.countDocuments({ status: true }),
        User.countDocuments(),
        User.countDocuments({ isActive: true }),
        Review.countDocuments({ status: "pending" }),
        Review.countDocuments({ "flags.count": { $gt: 0 } }),
      ]);

      const stats = {
        totalProducts,
        activeProducts,
        totalUsers,
        activeUsers,
        pendingReviews,
        flaggedReviews,
      };

      return new DashboardStatsResponseDTO(stats);
    } catch (error) {
      console.error("Get dashboard stats error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while fetching dashboard stats",
        500
      );
    }
  }

  // ========== REVIEW MODERATION ==========

  async getPendingReviews(page = 1, limit = 20) {
    try {
      const skip = (page - 1) * limit;

      const [reviews, total] = await Promise.all([
        Review.getPendingReviews(limit).skip(skip),
        Review.countDocuments({ status: "pending" }),
      ]);

      return new PendingReviewsResponseDTO(reviews, total, page, limit);
    } catch (error) {
      console.error("Get pending reviews error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while fetching pending reviews",
        500
      );
    }
  }

  async getFlaggedReviews(page = 1, limit = 20) {
    try {
      const skip = (page - 1) * limit;

      const [reviews, total] = await Promise.all([
        Review.getFlaggedReviews(limit).skip(skip),
        Review.countDocuments({ "flags.count": { $gt: 0 } }),
      ]);

      return new FlaggedReviewsResponseDTO(reviews, total, page, limit);
    } catch (error) {
      console.error("Get flagged reviews error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while fetching flagged reviews",
        500
      );
    }
  }

  async moderateReview(adminId, reviewId, actionData) {
    try {
      const admin = await Admin.findById(adminId).select("+activityLogs");

      if (!admin || !admin.hasPermission("reviews", "moderate")) {
        throw new ErrorResponseDTO(
          "You do not have permission to moderate reviews",
          403
        );
      }

      const review = await Review.findById(reviewId);

      if (!review) {
        throw new ErrorResponseDTO("Review not found", 404);
      }

      await review.addModerationAction({
        action: actionData.action,
        moderatorId: adminId,
        moderatorName: admin.fullName,
        reason: actionData.reason,
      });

      // Update product stats
      const product = await Product.findById(review.product);
      if (product) {
        await product.updateReviewStats();
      }

      admin.logActivity(
        "review_moderated",
        `Moderated review ${reviewId}: ${actionData.action}`
      );
      await admin.save();

      return {
        success: true,
        message: "Review moderated successfully",
      };
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Moderate review error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while moderating review",
        500
      );
    }
  }

  async respondToReview(adminId, reviewId, responseText) {
    try {
      const admin = await Admin.findById(adminId).select("+activityLogs");

      if (!admin || !admin.hasPermission("reviews", "respond")) {
        throw new ErrorResponseDTO(
          "You do not have permission to respond to reviews",
          403
        );
      }

      const review = await Review.findById(reviewId);

      if (!review) {
        throw new ErrorResponseDTO("Review not found", 404);
      }

      await review.addAdminResponse({
        text: responseText,
        respondedBy: adminId,
      });

      admin.logActivity("review_responded", `Responded to review ${reviewId}`);
      await admin.save();

      return {
        success: true,
        message: "Response added successfully",
      };
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Respond to review error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while responding to review",
        500
      );
    }
  }

  // ========== ACTIVITY LOGS ==========

  async getActivityLogs(adminId, page = 1, limit = 50) {
    try {
      const admin = await Admin.findById(adminId).select("+activityLogs");

      if (!admin) {
        throw new ErrorResponseDTO("Admin not found", 404);
      }

      const logs = admin.activityLogs
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice((page - 1) * limit, page * limit);

      return new AdminActivityLogsResponseDTO(logs);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Get activity logs error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while fetching activity logs",
        500
      );
    }
  }

  async getAllProducts(filters = {}, page = 1, limit = 20) {
    try {
      const query = {};

      // Filter by status
      if (filters.status !== undefined) {
        query.status = filters.status === "true";
      }

      // Filter by subcategories (any match)
      if (filters.subcategory) {
        query.subcategories = filters.subcategory;
      }

      // Filter by flags
      if (filters.is_featured === "true") {
        query.is_featured = true;
      }

      if (filters.is_best_seller === "true") {
        query.is_best_seller = true;
      }

      if (filters.is_heroProduct === "true") {
        query.is_heroProduct = true;
      }

      if (filters.is_organic === "true") {
        query.is_organic = true;
      }

      if (filters.is_raw === "true") {
        query.is_raw = true;
      }

      // Search by title
      if (filters.search) {
        query.title = { $regex: filters.search, $options: "i" };
      }

      // Filter by nectar source
      if (filters.nectar_source) {
        query["honey_attributes.nectar_source"] = {
          $regex: filters.nectar_source,
          $options: "i",
        };
      }

      // Filter by origin country
      if (filters.origin_country) {
        query.origin_country = {
          $regex: filters.origin_country,
          $options: "i",
        };
      }

      const skip = (page - 1) * limit;

      const [products, total] = await Promise.all([
        Product.find(query)
          .populate("subcategories", "titre slug")
          .populate("created_by", "firstName lastName email")
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Product.countDocuments(query),
      ]);

      return new ProductListResponseDTO(products, total, page, limit);
    } catch (error) {
      console.error("Get all products error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while fetching products",
        500
      );
    }
  }

  async getProductById(productId) {
    try {
      const product = await Product.findById(productId)
        .populate({
          path: "subcategory",
          select: "titre slug category",
          populate: {
            path: "category",
            select: "titre slug image_url", // Add any fields you need from Category
          },
        })
        .populate("created_by", "firstName lastName email")
        .populate("related_products", "title slug subtitle variants")
        .lean();

      if (!product) {
        throw new ErrorResponseDTO("Product not found", 404);
      }

      return new ProductResponseDTO(product);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Get product by ID error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while fetching product",
        500
      );
    }
  }

  // ========== CREATE PRODUCT ==========

  async createProduct(productData, processedFiles, adminId) {
    try {
      // Validate we have images
      if (!processedFiles || processedFiles.length === 0) {
        throw new ErrorResponseDTO(
          "At least one product image is required",
          400
        );
      }

      // Parse honey attributes
      let honeyAttributes;
      try {
        honeyAttributes =
          typeof productData.honey_attributes === "string"
            ? JSON.parse(productData.honey_attributes)
            : productData.honey_attributes;
      } catch (e) {
        throw new ErrorResponseDTO("Invalid honey_attributes format", 400);
      }

      // Parse subcategories (multiple)
      let subcategories;
      try {
        subcategories =
          typeof productData.subcategories === "string"
            ? JSON.parse(productData.subcategories)
            : productData.subcategories;
      } catch (e) {
        throw new ErrorResponseDTO("Invalid subcategories format", 400);
      }

      if (!Array.isArray(subcategories) || subcategories.length === 0) {
        throw new ErrorResponseDTO("At least one subcategory is required", 400);
      }

      // Build images array from uploaded files
      const imgs = processedFiles.map((file, index) => ({
        url: file.url,
        alt: `${productData.title} - Image ${index + 1}`,
        isPrimary: index === 0, // First image is primary
      }));

      // Parse certifications
      let certifications = [];
      if (productData.certifications) {
        try {
          certifications =
            typeof productData.certifications === "string"
              ? JSON.parse(productData.certifications)
              : productData.certifications;
        } catch (e) {
          certifications = [];
        }
      }

      // Parse tags
      const tags = this._parseArray(productData.tags);

      // Create product
      const product = new Product({
        title: productData.title.trim(),
        subtitle: productData.subtitle?.trim() || "",
        short_description: productData.short_description.trim(),
        description: productData.description.trim(),

        // Honey attributes
        honey_attributes: {
          nectar_source: honeyAttributes.nectar_source,
          harvest_season: honeyAttributes.harvest_season || "",
          color: honeyAttributes.color,
          smell: honeyAttributes.smell || "",
          taste: honeyAttributes.taste || "",
          consistency: honeyAttributes.consistency || "",
          health_benefits: honeyAttributes.health_benefits || [],
        },

        // Product details
        volume: productData.volume.trim(),
        sku: productData.sku.trim(),
        quantity: parseInt(productData.quantity),
        price: parseFloat(productData.price),
        sale_price: productData.sale_price
          ? parseFloat(productData.sale_price)
          : null,
        sale_starts_at: productData.sale_starts_at || null,
        sale_expired_at: productData.sale_expired_at || null,

        // Images
        imgs: imgs,

        // Multiple subcategories
        subcategories: subcategories,

        // Flags
        is_featured: this._parseBoolean(productData.is_featured),
        is_heroProduct: this._parseBoolean(productData.is_heroProduct),
        is_best_seller: this._parseBoolean(productData.is_best_seller),
        is_organic: this._parseBoolean(productData.is_organic) || false,
        is_raw: this._parseBoolean(productData.is_raw) !== false, // Default true

        // Origin
        origin_country: productData.origin_country?.trim() || "",
        origin_region: productData.origin_region?.trim() || "",

        // Certifications
        certifications: certifications,

        status:
          productData.status !== undefined
            ? this._parseBoolean(productData.status)
            : true,
        tags: tags,
        related_products: this._parseArray(productData.related_products),
        created_by: adminId,
      });

      await product.save();

      const admin = await Admin.findById(adminId).select("+activityLogs");
      admin.logActivity("product_created", `Created product: ${product.title}`);
      await admin.save();

      return {
        success: true,
        message: "Product created successfully",
        data: product,
      };
    } catch (error) {
      // Clean up uploaded images on error
      if (processedFiles && processedFiles.length > 0) {
        const imageUrls = processedFiles.map((f) => f.url);
        await deleteImages(imageUrls);
      }

      if (error instanceof ErrorResponseDTO) {
        throw error;
      }

      if (error.name === "ValidationError") {
        throw new ErrorResponseDTO(
          "Invalid product data",
          400,
          Object.values(error.errors).map((err) => ({
            field: err.path,
            message: err.message,
          }))
        );
      }

      if (error.code === 11000) {
        const field = Object.keys(error.keyPattern)[0];
        throw new ErrorResponseDTO(
          `Duplicate ${field}: this value already exists`,
          400
        );
      }

      console.error("Create product error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while creating product",
        500
      );
    }
  }

  // ========== UPDATE PRODUCT ==========

  async updateProduct(productId, updateData, processedFiles, adminId) {
    try {
      const product = await Product.findById(productId);

      if (!product) {
        throw new ErrorResponseDTO("Product not found", 404);
      }

      // Store images to be deleted
      const imagesToDelete = [];

      // Update basic fields
      if (updateData.title) product.title = updateData.title.trim();
      if (updateData.subtitle !== undefined)
        product.subtitle = updateData.subtitle.trim();
      if (updateData.short_description)
        product.short_description = updateData.short_description.trim();
      if (updateData.description)
        product.description = updateData.description.trim();

      // Update honey attributes
      if (updateData.honey_attributes) {
        let honeyAttributes;
        try {
          honeyAttributes =
            typeof updateData.honey_attributes === "string"
              ? JSON.parse(updateData.honey_attributes)
              : updateData.honey_attributes;
        } catch (e) {
          throw new ErrorResponseDTO("Invalid honey_attributes format", 400);
        }

        if (honeyAttributes.nectar_source !== undefined)
          product.honey_attributes.nectar_source =
            honeyAttributes.nectar_source;
        if (honeyAttributes.harvest_season !== undefined)
          product.honey_attributes.harvest_season =
            honeyAttributes.harvest_season;
        if (honeyAttributes.color !== undefined)
          product.honey_attributes.color = honeyAttributes.color;
        if (honeyAttributes.smell !== undefined)
          product.honey_attributes.smell = honeyAttributes.smell;
        if (honeyAttributes.taste !== undefined)
          product.honey_attributes.taste = honeyAttributes.taste;
        if (honeyAttributes.consistency !== undefined)
          product.honey_attributes.consistency = honeyAttributes.consistency;
        if (honeyAttributes.health_benefits !== undefined)
          product.honey_attributes.health_benefits =
            honeyAttributes.health_benefits;
      }

      // Update product details
      if (updateData.volume) product.volume = updateData.volume.trim();
      if (updateData.sku) product.sku = updateData.sku.trim();
      if (updateData.quantity !== undefined)
        product.quantity = parseInt(updateData.quantity);
      if (updateData.price !== undefined)
        product.price = parseFloat(updateData.price);
      if (updateData.sale_price !== undefined)
        product.sale_price = updateData.sale_price
          ? parseFloat(updateData.sale_price)
          : null;
      if (updateData.sale_starts_at !== undefined)
        product.sale_starts_at = updateData.sale_starts_at;
      if (updateData.sale_expired_at !== undefined)
        product.sale_expired_at = updateData.sale_expired_at;

      // Update subcategories
      if (updateData.subcategories) {
        let subcategories;
        try {
          subcategories =
            typeof updateData.subcategories === "string"
              ? JSON.parse(updateData.subcategories)
              : updateData.subcategories;
        } catch (e) {
          throw new ErrorResponseDTO("Invalid subcategories format", 400);
        }

        if (!Array.isArray(subcategories) || subcategories.length === 0) {
          throw new ErrorResponseDTO(
            "At least one subcategory is required",
            400
          );
        }

        product.subcategories = subcategories;
      }

      // Update flags
      if (updateData.is_featured !== undefined)
        product.is_featured = this._parseBoolean(updateData.is_featured);
      if (updateData.is_heroProduct !== undefined)
        product.is_heroProduct = this._parseBoolean(updateData.is_heroProduct);
      if (updateData.is_best_seller !== undefined)
        product.is_best_seller = this._parseBoolean(updateData.is_best_seller);
      if (updateData.is_organic !== undefined)
        product.is_organic = this._parseBoolean(updateData.is_organic);
      if (updateData.is_raw !== undefined)
        product.is_raw = this._parseBoolean(updateData.is_raw);

      // Update origin
      if (updateData.origin_country !== undefined)
        product.origin_country = updateData.origin_country.trim();
      if (updateData.origin_region !== undefined)
        product.origin_region = updateData.origin_region.trim();

      // Update certifications
      if (updateData.certifications) {
        product.certifications = this._parseArray(updateData.certifications);
      }

      // Update status
      if (updateData.status !== undefined)
        product.status = this._parseBoolean(updateData.status);

      // Update tags
      if (updateData.tags) product.tags = this._parseArray(updateData.tags);

      // Update related products
      if (updateData.related_products)
        product.related_products = this._parseArray(
          updateData.related_products
        );

      // Handle image updates
      let deletedImageUrls = [];
      if (updateData.deletedImages) {
        deletedImageUrls = this._parseArray(updateData.deletedImages);
        imagesToDelete.push(...deletedImageUrls);
      }

      // Process images
      if (processedFiles && processedFiles.length > 0) {
        // Remove deleted images
        let existingImages = product.imgs.filter(
          (img) => !deletedImageUrls.includes(img.url)
        );

        // Add new images
        const newImages = processedFiles.map((file, index) => ({
          url: file.url,
          alt: `${product.title} - Image ${existingImages.length + index + 1}`,
          isPrimary: existingImages.length === 0 && index === 0,
        }));

        product.imgs = [...existingImages, ...newImages];
      } else if (deletedImageUrls.length > 0) {
        // Only deleting images
        product.imgs = product.imgs.filter(
          (img) => !deletedImageUrls.includes(img.url)
        );
      }

      // Ensure at least one image
      if (product.imgs.length === 0) {
        throw new ErrorResponseDTO("Product must have at least one image", 400);
      }

      // Ensure one image is primary
      const hasPrimary = product.imgs.some((img) => img.isPrimary);
      if (!hasPrimary) {
        product.imgs[0].isPrimary = true;
      }

      await product.save();

      // Clean up deleted images
      if (imagesToDelete.length > 0) {
        await deleteImages(imagesToDelete);
      }

      // Log activity
      const admin = await Admin.findById(adminId).select("+activityLogs");
      if (admin) {
        admin.logActivity(
          "product_updated",
          `Updated product: ${product.title}`
        );
        await admin.save();
      }

      return {
        success: true,
        message: "Product updated successfully",
        data: product,
      };
    } catch (error) {
      // Clean up newly uploaded images on error
      if (processedFiles && processedFiles.length > 0) {
        const imageUrls = processedFiles.map((f) => f.url);
        await deleteImages(imageUrls);
      }

      if (error instanceof ErrorResponseDTO) {
        throw error;
      }

      if (error.name === "ValidationError") {
        throw new ErrorResponseDTO(
          "Invalid product data",
          400,
          Object.values(error.errors).map((err) => ({
            field: err.path,
            message: err.message,
          }))
        );
      }

      if (error.code === 11000) {
        const field = Object.keys(error.keyPattern)[0];
        throw new ErrorResponseDTO(
          `Duplicate ${field}: this value already exists`,
          400
        );
      }

      console.error("Update product error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while updating product",
        500
      );
    }
  }

  // ========== DELETE PRODUCT ==========

  async deleteProduct(productId) {
    try {
      const product = await Product.findById(productId);

      if (!product) {
        throw new ErrorResponseDTO("Product not found", 404);
      }

      // Collect all images for cleanup
      const imageUrls = product.imgs.map((img) => img.url);

      await product.deleteOne();

      // Clean up images
      if (imageUrls.length > 0) {
        await deleteImages(imageUrls);
      }

      return {
        success: true,
        message: "Product deleted successfully",
      };
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Delete product error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while deleting product",
        500
      );
    }
  }

  // ========== TOGGLE STATUS ==========

  async toggleProductStatus(productId) {
    try {
      const product = await Product.findById(productId);

      if (!product) {
        throw new ErrorResponseDTO("Product not found", 404);
      }

      product.status = !product.status;
      await product.save();

      return {
        success: true,
        message: `Product ${
          product.status ? "activated" : "deactivated"
        } successfully`,
        data: { status: product.status },
      };
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Toggle product status error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while toggling product status",
        500
      );
    }
  }

  async toggleFeaturedStatus(productId) {
    try {
      const product = await Product.findById(productId);

      if (!product) {
        throw new ErrorResponseDTO("Product not found", 404);
      }

      product.is_featured = !product.is_featured;
      await product.save();

      return {
        success: true,
        message: `Product ${
          product.is_featured ? "marked as featured" : "unmarked as featured"
        }`,
        data: { is_featured: product.is_featured },
      };
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Toggle featured status error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while toggling featured status",
        500
      );
    }
  }

  // ========== ORDER MANAGEMENT SERVICES ==========

  /**
   * Get all orders with advanced filtering and pagination
   */
  async getAllOrders(page = 1, limit = 20, filters = {}) {
    try {
      const skip = (page - 1) * limit;
      const query = {};

      // Filter by status
      if (filters.status) {
        query.status = filters.status;
      }

      // Filter by date range
      if (filters.startDate || filters.endDate) {
        query.orderDate = {};
        if (filters.startDate) {
          query.orderDate.$gte = new Date(filters.startDate);
        }
        if (filters.endDate) {
          query.orderDate.$lte = new Date(filters.endDate);
        }
      }

      // Filter by user
      if (filters.userId) {
        query.user = filters.userId;
      }

      // Filter by anonymous orders
      if (filters.isAnonymous !== undefined) {
        query.isAnonymous = filters.isAnonymous === "true";
      }

      // Search by order number
      if (filters.orderNumber) {
        query.orderNumber = { $regex: filters.orderNumber, $options: "i" };
      }

      // Filter by total amount range
      if (filters.minAmount || filters.maxAmount) {
        query.totalAmount = {};
        if (filters.minAmount) {
          query.totalAmount.$gte = parseFloat(filters.minAmount);
        }
        if (filters.maxAmount) {
          query.totalAmount.$lte = parseFloat(filters.maxAmount);
        }
      }

      const [orders, total] = await Promise.all([
        Order.find(query)
          .populate("user", "email firstName lastName phone")
          .populate({
            path: "items.product",
            select: "title slug status", // UPDATED: No variant fields needed
          })
          .populate({
            path: "items.pack",
            select: "titre slug status",
          })
          .sort({ orderDate: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Order.countDocuments(query),
      ]);

      const pagination = {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        itemsPerPage: limit,
        hasNextPage: page < Math.ceil(total / limit),
        hasPrevPage: page > 1,
      };

      return new OrderListResponseDTO(orders, pagination);
    } catch (error) {
      console.error("Get all orders error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while fetching orders",
        500
      );
    }
  }

  /**
   * Get recent orders (admin dashboard)
   */
  async getRecentOrders(limit = 20) {
    try {
      const orders = await Order.find()
        .populate("user", "email firstName lastName")
        .populate({
          path: "items.product",
          select: "title slug", // UPDATED: Simplified selection
        })
        .populate({
          path: "items.pack",
          select: "titre slug",
        })
        .sort({ orderDate: -1 })
        .limit(limit)
        .lean();

      return {
        success: true,
        data: orders.map((order) => new OrderSummaryDTO(order)),
        count: orders.length,
      };
    } catch (error) {
      console.error("Get recent orders error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while fetching recent orders",
        500
      );
    }
  }

  /**
   * Get orders by status with pagination
   */
  async getOrdersByStatus(status, page = 1, limit = 20) {
    try {
      const validStatuses = [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
      ];

      if (!validStatuses.includes(status)) {
        throw new ErrorResponseDTO(`Invalid status: ${status}`, 400);
      }

      const skip = (page - 1) * limit;

      const [orders, total] = await Promise.all([
        Order.find({ status })
          .populate("user", "email firstName lastName")
          .populate({
            path: "items.product",
            select: "title slug",
          })
          .populate({
            path: "items.pack",
            select: "titre slug",
          })
          .sort({ orderDate: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Order.countDocuments({ status }),
      ]);

      const pagination = {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        itemsPerPage: limit,
        hasNextPage: page < Math.ceil(total / limit),
        hasPrevPage: page > 1,
      };

      return new OrderListResponseDTO(orders, pagination);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Get orders by status error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while fetching orders",
        500
      );
    }
  }

  /**
   * Get single order by ID
   */
  async getOrderById(orderId) {
    try {
      const order = await Order.findById(orderId)
        .populate("user", "email firstName lastName phone")
        .populate({
          path: "items.product",
          select: "title slug subtitle status", // UPDATED: No variant fields
        })
        .populate({
          path: "items.pack",
          select: "titre slug status",
        })
        .lean();

      if (!order) {
        throw new ErrorResponseDTO("Order not found", 404);
      }

      return new OrderResponseDTO(order);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Get order by ID error:", error);
      throw new ErrorResponseDTO("An error occurred while fetching order", 500);
    }
  }

  /**
   * Update order status
   */
  async updateOrderStatus(adminId, orderId, newStatus, reason = null) {
    try {
      const admin = await Admin.findById(adminId).select("+activityLogs");

      if (!admin) {
        throw new ErrorResponseDTO("Admin not found", 404);
      }

      const order = await Order.findById(orderId);

      if (!order) {
        throw new ErrorResponseDTO("Order not found", 404);
      }

      // Validate status transition
      const validStatuses = [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
      ];
      if (!validStatuses.includes(newStatus)) {
        throw new ErrorResponseDTO(`Invalid status: ${newStatus}`, 400);
      }

      try {
        // Use the model's updateStatus method
        order.updateStatus(newStatus);

        // If cancelling, add reason and restore stock
        if (newStatus === "cancelled" && reason) {
          order.cancellationReason = reason;

          // UPDATED: Restore stock at product level (no variants)
          for (const item of order.items) {
            if (item.itemType === "product") {
              const product = await Product.findById(item.product);
              if (product) {
                product.quantity += item.quantity;
                product.orders_count = Math.max(0, product.orders_count - 1);
                product.order_amount = Math.max(
                  0,
                  product.order_amount - item.subtotal
                );
                await product.save();
              }
            } else if (item.itemType === "pack") {
              const pack = await Pack.findById(item.pack);
              if (pack) {
                pack.quantity_available += item.quantity;
                pack.orders_count = Math.max(0, pack.orders_count - 1);

                // Update pack stock status
                if (pack.quantity_available > 5) {
                  pack.stock_status = "in_stock";
                } else if (pack.quantity_available > 0) {
                  pack.stock_status = "limited_stock";
                }

                await pack.save();
              }
            }
          }
        }

        await order.save();

        // Log admin activity
        admin.logActivity(
          "order_status_updated",
          `Updated order ${order.orderNumber} status to ${newStatus}`,
          null,
          null
        );
        await admin.save();

        return {
          success: true,
          message: `Order status updated to ${newStatus}`,
          data: new OrderResponseDTO(order),
        };
      } catch (updateError) {
        throw new ErrorResponseDTO(updateError.message, 400);
      }
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Update order status error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while updating order status",
        500
      );
    }
  }

  /**
   * Add tracking number to order
   */
  async addTrackingNumber(adminId, orderId, trackingNumber, carrier = null) {
    try {
      const admin = await Admin.findById(adminId).select("+activityLogs");

      if (!admin) {
        throw new ErrorResponseDTO("Admin not found", 404);
      }

      const order = await Order.findById(orderId);

      if (!order) {
        throw new ErrorResponseDTO("Order not found", 404);
      }

      if (order.status !== "processing" && order.status !== "shipped") {
        throw new ErrorResponseDTO(
          "Tracking number can only be added to processing or shipped orders",
          400
        );
      }

      // Add tracking information
      order.trackingNumber = trackingNumber;
      if (carrier) {
        order.carrier = carrier;
      }

      // If order is in processing, move to shipped
      if (order.status === "processing") {
        order.updateStatus("shipped");
      }

      await order.save();

      // Log admin activity
      admin.logActivity(
        "tracking_added",
        `Added tracking number ${trackingNumber} to order ${order.orderNumber}`,
        null,
        null
      );
      await admin.save();

      return {
        success: true,
        message: "Tracking number added successfully",
        data: new OrderResponseDTO(order),
      };
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Add tracking number error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while adding tracking number",
        500
      );
    }
  }

  /**
   * Cancel order (admin)
   */
  async cancelOrder(adminId, orderId, reason) {
    try {
      const admin = await Admin.findById(adminId).select("+activityLogs");

      if (!admin) {
        throw new ErrorResponseDTO("Admin not found", 404);
      }

      const order = await Order.findById(orderId);

      if (!order) {
        throw new ErrorResponseDTO("Order not found", 404);
      }

      if (!order.canBeCancelled) {
        throw new ErrorResponseDTO(
          "Order cannot be cancelled at this stage",
          400
        );
      }

      order.cancelOrder(reason);

      // UPDATED: Restore stock at product level
      for (const item of order.items) {
        if (item.itemType === "product") {
          const product = await Product.findById(item.product);
          if (product) {
            product.quantity += item.quantity;
            product.orders_count = Math.max(0, product.orders_count - 1);
            product.order_amount = Math.max(
              0,
              product.order_amount - item.subtotal
            );
            await product.save();
          }
        } else if (item.itemType === "pack") {
          const pack = await Pack.findById(item.pack);
          if (pack) {
            pack.quantity_available += item.quantity;
            pack.orders_count = Math.max(0, pack.orders_count - 1);

            // Update pack stock status
            if (pack.quantity_available > 5) {
              pack.stock_status = "in_stock";
            } else if (pack.quantity_available > 0) {
              pack.stock_status = "limited_stock";
            }

            await pack.save();
          }
        }
      }

      await order.save();

      // Log admin activity
      admin.logActivity(
        "order_cancelled",
        `Cancelled order ${order.orderNumber}. Reason: ${reason}`,
        null,
        null
      );
      await admin.save();

      return {
        success: true,
        message: "Order cancelled successfully",
        data: new OrderResponseDTO(order),
      };
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Cancel order error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while cancelling order",
        500
      );
    }
  }

  /**
   * Search orders with advanced filters
   */
  async searchOrders(searchParams, page = 1, limit = 20) {
    try {
      const {
        query,
        status,
        startDate,
        endDate,
        minAmount,
        maxAmount,
        email,
        phone,
      } = searchParams;

      const searchQuery = {};

      // Text search (order number, customer name, email)
      if (query) {
        searchQuery.$or = [
          { orderNumber: { $regex: query, $options: "i" } },
          { "shippingAddress.firstName": { $regex: query, $options: "i" } },
          { "shippingAddress.lastName": { $regex: query, $options: "i" } },
          { customerEmail: { $regex: query, $options: "i" } },
        ];
      }

      // Status filter
      if (status) {
        searchQuery.status = status;
      }

      // Date range
      if (startDate || endDate) {
        searchQuery.orderDate = {};
        if (startDate) {
          searchQuery.orderDate.$gte = new Date(startDate);
        }
        if (endDate) {
          searchQuery.orderDate.$lte = new Date(endDate);
        }
      }

      // Amount range
      if (minAmount || maxAmount) {
        searchQuery.totalAmount = {};
        if (minAmount) {
          searchQuery.totalAmount.$gte = parseFloat(minAmount);
        }
        if (maxAmount) {
          searchQuery.totalAmount.$lte = parseFloat(maxAmount);
        }
      }

      // Email search
      if (email) {
        searchQuery.$or = searchQuery.$or || [];
        searchQuery.$or.push({
          customerEmail: { $regex: email, $options: "i" },
        });
      }

      // Phone search
      if (phone) {
        searchQuery.$or = searchQuery.$or || [];
        searchQuery.$or.push(
          { customerPhone: { $regex: phone, $options: "i" } },
          { "shippingAddress.phone": { $regex: phone, $options: "i" } }
        );
      }

      const skip = (page - 1) * limit;

      const [orders, total] = await Promise.all([
        Order.find(searchQuery)
          .populate("user", "email firstName lastName")
          .populate({
            path: "items.product",
            select: "title slug",
          })
          .populate({
            path: "items.pack",
            select: "titre slug",
          })
          .sort({ orderDate: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Order.countDocuments(searchQuery),
      ]);

      const pagination = {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        itemsPerPage: limit,
        hasNextPage: page < Math.ceil(total / limit),
        hasPrevPage: page > 1,
      };

      return new OrderListResponseDTO(orders, pagination);
    } catch (error) {
      console.error("Search orders error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while searching orders",
        500
      );
    }
  }

  /**
   * Get overall order statistics
   */
  async getOverallOrderStats(startDate = null, endDate = null) {
    try {
      const dateFilter = {};
      if (startDate || endDate) {
        dateFilter.orderDate = {};
        if (startDate) dateFilter.orderDate.$gte = new Date(startDate);
        if (endDate) dateFilter.orderDate.$lte = new Date(endDate);
      }

      const [
        totalOrders,
        totalRevenue,
        statusCounts,
        averageOrderValue,
        topProducts,
      ] = await Promise.all([
        // Total orders count
        Order.countDocuments(dateFilter),

        // Total revenue (excluding cancelled orders)
        Order.aggregate([
          {
            $match: {
              ...dateFilter,
              status: { $ne: "cancelled" },
            },
          },
          {
            $group: {
              _id: null,
              total: { $sum: "$totalAmount" },
            },
          },
        ]),

        // Orders by status
        Order.aggregate([
          { $match: dateFilter },
          {
            $group: {
              _id: "$status",
              count: { $sum: 1 },
            },
          },
        ]),

        // Average order value
        Order.aggregate([
          {
            $match: {
              ...dateFilter,
              status: { $ne: "cancelled" },
            },
          },
          {
            $group: {
              _id: null,
              average: { $avg: "$totalAmount" },
            },
          },
        ]),

        // UPDATED: Top selling products (no variant aggregation)
        Order.aggregate([
          {
            $match: {
              ...dateFilter,
              status: { $ne: "cancelled" },
            },
          },
          { $unwind: "$items" },
          {
            $match: {
              "items.itemType": "product",
            },
          },
          {
            $group: {
              _id: "$items.product",
              totalQuantity: { $sum: "$items.quantity" },
              totalRevenue: { $sum: "$items.subtotal" },
              orderCount: { $sum: 1 },
            },
          },
          { $sort: { totalQuantity: -1 } },
          { $limit: 10 },
          {
            $lookup: {
              from: "products",
              localField: "_id",
              foreignField: "_id",
              as: "product",
            },
          },
          { $unwind: "$product" },
        ]),
      ]);

      // Format status counts
      const formattedStatusCounts = {
        pending: 0,
        confirmed: 0,
        processing: 0,
        shipped: 0,
        delivered: 0,
        cancelled: 0,
      };

      statusCounts.forEach((item) => {
        formattedStatusCounts[item._id] = item.count;
      });

      return {
        success: true,
        data: {
          totalOrders,
          totalRevenue: totalRevenue[0]?.total || 0,
          averageOrderValue: averageOrderValue[0]?.average || 0,
          statusCounts: formattedStatusCounts,
          topProducts: topProducts.map((item) => ({
            productId: item._id,
            title: item.product.title,
            slug: item.product.slug,
            volume: item.product.volume, // UPDATED: Show volume instead of variant
            totalQuantity: item.totalQuantity,
            totalRevenue: item.totalRevenue,
            orderCount: item.orderCount,
          })),
        },
      };
    } catch (error) {
      console.error("Get overall stats error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while fetching statistics",
        500
      );
    }
  }

  /**
   * Get order statistics by date range (for charts/graphs)
   */
  async getOrderStatsByDateRange(startDate, endDate, groupBy = "day") {
    try {
      let dateGrouping;

      switch (groupBy) {
        case "hour":
          dateGrouping = {
            year: { $year: "$orderDate" },
            month: { $month: "$orderDate" },
            day: { $dayOfMonth: "$orderDate" },
            hour: { $hour: "$orderDate" },
          };
          break;
        case "day":
          dateGrouping = {
            year: { $year: "$orderDate" },
            month: { $month: "$orderDate" },
            day: { $dayOfMonth: "$orderDate" },
          };
          break;
        case "week":
          dateGrouping = {
            year: { $year: "$orderDate" },
            week: { $week: "$orderDate" },
          };
          break;
        case "month":
          dateGrouping = {
            year: { $year: "$orderDate" },
            month: { $month: "$orderDate" },
          };
          break;
        default:
          dateGrouping = {
            year: { $year: "$orderDate" },
            month: { $month: "$orderDate" },
            day: { $dayOfMonth: "$orderDate" },
          };
      }

      const stats = await Order.aggregate([
        {
          $match: {
            orderDate: {
              $gte: new Date(startDate),
              $lte: new Date(endDate),
            },
          },
        },
        {
          $group: {
            _id: dateGrouping,
            totalOrders: { $sum: 1 },
            totalRevenue: {
              $sum: {
                $cond: [{ $ne: ["$status", "cancelled"] }, "$totalAmount", 0],
              },
            },
            averageOrderValue: {
              $avg: {
                $cond: [
                  { $ne: ["$status", "cancelled"] },
                  "$totalAmount",
                  null,
                ],
              },
            },
            cancelledOrders: {
              $sum: {
                $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0],
              },
            },
          },
        },
        { $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 } },
      ]);

      return {
        success: true,
        data: stats,
      };
    } catch (error) {
      console.error("Get stats by date range error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while fetching statistics",
        500
      );
    }
  }

  async createCategory(categoryData, imageFile) {
    try {
      // Validate image
      if (!imageFile) {
        throw new ErrorResponseDTO("L'image de la catégorie est requise", 400);
      }

      console.log("Creating category with image:", imageFile.url);
      console.log("Creating category with data:", categoryData);

      const category = await Category.create({
        titre: categoryData.titre,
        description: categoryData.description || "",
        image_url: imageFile.url,
        status:
          categoryData.status !== undefined
            ? this._parseBoolean(categoryData.status)
            : true,
        order: categoryData.order || 0,
      });

      console.log("Category created successfully:", category);

      // Return with presigned URL
      const categoryWithUrl = await addPresignedUrlToCategory(
        category.toObject()
      );

      return new CategoryDTO(categoryWithUrl);
    } catch (error) {
      // ✅ ADD THIS - Log the actual error
      console.error("Create category error details:", error);
      console.error("Error name:", error.name);
      console.error("Error message:", error.message);

      if (error.errors) {
        console.error(
          "Validation errors:",
          JSON.stringify(error.errors, null, 2)
        );
      }

      // Clean up uploaded image on error
      if (imageFile?.url) {
        await deleteImages([imageFile.url]);
      }

      if (error instanceof ErrorResponseDTO) {
        throw error;
      }

      if (error.name === "ValidationError") {
        const validationErrors = Object.values(error.errors).map((err) => ({
          field: err.path,
          message: err.message,
        }));
        throw new ErrorResponseDTO("Validation failed", 400, validationErrors);
      }

      if (error.code === 11000) {
        const field = Object.keys(error.keyPattern)[0];
        throw new ErrorResponseDTO(
          `Une catégorie avec ce ${field} existe déjà`,
          400
        );
      }

      console.error("Create category error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while creating category",
        500
      );
    }
  }

  async updateCategory(id, updateData, imageFile = null) {
    try {
      const category = await Category.findById(id);

      if (!category) {
        // Clean up new image if uploaded
        if (imageFile?.url) {
          await deleteImages([imageFile.url]);
        }
        throw new ErrorResponseDTO("Catégorie non trouvée", 404);
      }

      // Store old image key for deletion
      const oldImageKey = category.image_url;

      // Update fields
      if (updateData.titre !== undefined) category.titre = updateData.titre;
      if (updateData.description !== undefined)
        category.description = updateData.description;
      if (updateData.status !== undefined)
        category.status = this._parseBoolean(updateData.status);
      if (updateData.order !== undefined) category.order = updateData.order;

      // Update image if new one provided
      if (imageFile) {
        category.image_url = imageFile.url;
      }

      await category.save();

      // Delete old image if replaced
      if (imageFile && oldImageKey) {
        await deleteImages([oldImageKey]);
      }

      // Return with presigned URL
      const categoryWithUrl = await addPresignedUrlToCategory(
        category.toObject()
      );

      return new CategoryDTO(categoryWithUrl);
    } catch (error) {
      // Clean up new image on error
      if (imageFile?.url) {
        await deleteImages([imageFile.url]);
      }

      if (error instanceof ErrorResponseDTO) {
        throw error;
      }

      if (error.code === 11000) {
        const field = Object.keys(error.keyPattern)[0];
        throw new ErrorResponseDTO(
          `Une catégorie avec ce ${field} existe déjà`,
          400
        );
      }

      console.error("Update category error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while updating category",
        500
      );
    }
  }

  async deleteCategory(id) {
    try {
      const category = await Category.findById(id);

      if (!category) {
        throw new ErrorResponseDTO("Catégorie non trouvée", 404);
      }

      // Check if there are products in this category
      const SubCategory = require("../models/SubCategoryModel");
      const subcategories = await SubCategory.find({ category: id }).select(
        "_id"
      );
      const subcategoryIds = subcategories.map((sub) => sub._id);

      const productsCount = await Product.countDocuments({
        subcategory: { $in: subcategoryIds },
      });

      if (productsCount > 0) {
        throw new ErrorResponseDTO(
          `Impossible de supprimer cette catégorie. Elle contient ${productsCount} produit(s). Veuillez d'abord supprimer ou déplacer les produits.`,
          400
        );
      }

      // Store image URL for cleanup
      const imageUrl = category.image_url;

      await category.deleteOne();

      // Clean up image from S3
      if (imageUrl) {
        await deleteImages([imageUrl]);
      }

      return { success: true, message: "Catégorie supprimée avec succès" };
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Delete category error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while deleting category",
        500
      );
    }
  }
  async createHero(heroData, imageFile) {
    try {
      // Validate image
      if (!imageFile) {
        throw new ErrorResponseDTO("L'image du hero est requise", 400);
      }

      const createDto = new CreateHeroDto({
        ...heroData,
        image_url: imageFile.url, // Store the S3 key
      });

      const hero = await Hero.create(createDto);

      // Return with presigned URL
      const heroWithUrl = await addPresignedUrlToHero(hero.toObject());

      return new HeroDto(heroWithUrl);
    } catch (error) {
      // Clean up uploaded image on error
      if (imageFile?.url) {
        await deleteImages([imageFile.url]);
      }

      if (error instanceof ErrorResponseDTO) {
        throw error;
      }

      if (error.code === 11000) {
        throw new ErrorResponseDTO("Un hero avec ce slug existe déjà", 400);
      }

      console.error("Create hero error:", error);
      throw new ErrorResponseDTO("An error occurred while creating hero", 500);
    }
  }

  async updateHero(id, updateData, imageFile = null) {
    try {
      const hero = await Hero.findById(id);

      if (!hero) {
        // Clean up new image if uploaded
        if (imageFile?.url) {
          await deleteImages([imageFile.url]);
        }
        throw new ErrorResponseDTO("Hero non trouvé", 404);
      }

      // Store old image key for deletion
      const oldImageKey = hero.image_url;

      // Build update object
      const updateDto = new UpdateHeroDto(updateData);

      // Update image if new one provided
      if (imageFile) {
        updateDto.image_url = imageFile.url;
      }

      const updatedHero = await Hero.findByIdAndUpdate(id, updateDto, {
        new: true,
        runValidators: true,
      });

      // Delete old image if replaced
      if (imageFile && oldImageKey) {
        await deleteImages([oldImageKey]);
      }

      // Return with presigned URL
      const heroWithUrl = await addPresignedUrlToHero(updatedHero.toObject());

      return new HeroDto(heroWithUrl);
    } catch (error) {
      // Clean up new image on error
      if (imageFile?.url) {
        await deleteImages([imageFile.url]);
      }

      if (error instanceof ErrorResponseDTO) {
        throw error;
      }

      console.error("Update hero error:", error);
      throw new ErrorResponseDTO("An error occurred while updating hero", 500);
    }
  }

  async updateHero(id, updateData, imageFile = null) {
    try {
      const hero = await Hero.findById(id);

      if (!hero) {
        // Clean up new image if uploaded
        if (imageFile?.url) {
          await deleteImages([imageFile.url]);
        }
        throw new ErrorResponseDTO("Hero non trouvé", 404);
      }

      // Store old image key for deletion
      const oldImageKey = hero.image_url;

      // Build update object
      const updateDto = new UpdateHeroDto(updateData);

      // Update image if new one provided
      if (imageFile) {
        updateDto.image_url = imageFile.url;
      }

      const updatedHero = await Hero.findByIdAndUpdate(id, updateDto, {
        new: true,
        runValidators: true,
      });

      // Delete old image if replaced
      if (imageFile && oldImageKey) {
        await deleteImages([oldImageKey]);
      }

      // Return with presigned URL
      const heroWithUrl = await addPresignedUrlToHero(updatedHero.toObject());

      return new HeroDto(heroWithUrl);
    } catch (error) {
      // Clean up new image on error
      if (imageFile?.url) {
        await deleteImages([imageFile.url]);
      }

      if (error instanceof ErrorResponseDTO) {
        throw error;
      }

      console.error("Update hero error:", error);
      throw new ErrorResponseDTO("An error occurred while updating hero", 500);
    }
  }

  async setActiveHero(id) {
    try {
      const hero = await Hero.findById(id);

      if (!hero) {
        throw new ErrorResponseDTO("Hero non trouvé", 404);
      }

      // Deactivate all heroes
      await Hero.updateMany({}, { is_active: false });

      // Activate the selected hero
      hero.is_active = true;
      await hero.save();

      // Return with presigned URL
      const heroWithUrl = await addPresignedUrlToHero(hero.toObject());

      return new HeroDto(heroWithUrl);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Set active hero error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while setting active hero",
        500
      );
    }
  }

  async deleteHero(id) {
    try {
      const hero = await Hero.findById(id);

      if (!hero) {
        throw new ErrorResponseDTO("Hero non trouvé", 404);
      }

      // Store image URL for cleanup
      const imageUrl = hero.image_url;

      await hero.deleteOne();

      // Clean up image from S3
      if (imageUrl) {
        await deleteImages([imageUrl]);
      }

      return { success: true, message: "Hero supprimé avec succès" };
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Delete hero error:", error);
      throw new ErrorResponseDTO("An error occurred while deleting hero", 500);
    }
  }

  /**
   * Get all packs with filtering
   */
  async getAllPacks(page = 1, limit = 20, filters = {}) {
    try {
      const query = {};

      // Filter by status
      if (filters.status !== undefined) {
        query.status = filters.status === "true";
      }

      // Filter by pack type
      if (filters.pack_type) {
        query.pack_type = filters.pack_type;
      }

      // Filter by category
      if (filters.category) {
        query.category = filters.category;
      }

      // Filter by featured
      if (filters.is_featured !== undefined) {
        query.is_featured = filters.is_featured === "true";
      }

      // Search by title
      if (filters.search) {
        query.titre = { $regex: filters.search, $options: "i" };
      }

      const skip = (page - 1) * limit;

      const [packs, total] = await Promise.all([
        Pack.find(query)
          .populate({
            path: "products.product",
            select: "title slug variants subtitle",
          })
          .populate("category", "titre slug image_url")
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Pack.countDocuments(query),
      ]);

      return new PackListResponseDTO(packs, total, page, limit);
    } catch (error) {
      console.error("Get all packs error:", error);
      throw new ErrorResponseDTO("An error occurred while fetching packs", 500);
    }
  }

  /**
   * Get single pack by ID
   */
  async getPackById(packId) {
    try {
      const pack = await Pack.findById(packId)
        .populate({
          path: "products.product",
          select: "title slug variants subtitle stock_status",
        })
        .populate("category", "titre slug image_url")
        .lean();

      if (!pack) {
        throw new ErrorResponseDTO("Pack not found", 404);
      }

      return new PackResponseDTO(pack);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Get pack by ID error:", error);
      throw new ErrorResponseDTO("An error occurred while fetching pack", 500);
    }
  }

  /**
   * Create new pack with image upload
   */
  async createPack(packData, processedFiles, adminId) {
    try {
      const admin = await Admin.findById(adminId).select("+activityLogs");

      if (!admin) {
        throw new ErrorResponseDTO("Admin not found", 404);
      }

      // Validate we have images
      if (!processedFiles || processedFiles.length === 0) {
        throw new ErrorResponseDTO("At least one pack image is required", 400);
      }

      // Parse products
      let products = this._parseArray(packData.products);
      if (!Array.isArray(products) || products.length === 0) {
        throw new ErrorResponseDTO("At least one product is required", 400);
      }

      // Verify all products exist
      const productIds = products.map((p) => p.product);
      const existingProducts = await Product.find({ _id: { $in: productIds } });

      if (existingProducts.length !== productIds.length) {
        // Clean up uploaded images on error
        const imageUrls = processedFiles.map((f) => f.url);
        await deleteImages(imageUrls);
        throw new ErrorResponseDTO("One or more products not found", 404);
      }

      // Verify category exists if provided
      if (packData.category) {
        const category = await Category.findById(packData.category);
        if (!category) {
          // Clean up uploaded images on error
          const imageUrls = processedFiles.map((f) => f.url);
          await deleteImages(imageUrls);
          throw new ErrorResponseDTO("Category not found", 404);
        }
      }

      // Build image_url array from uploaded files
      const image_url = processedFiles.map((file, index) => ({
        url: file.url,
        alt: `${packData.titre} - Image ${index + 1}`,
        isPrimary: index === 0, // First image is primary
      }));

      // Parse tags
      const tags = this._parseArray(packData.tags);

      // Create pack
      const pack = new Pack({
        titre: packData.titre.trim(),
        label: packData.label?.trim() || "NOS ROUTINES",
        short_description: packData.short_description?.trim() || "",
        description: packData.description?.trim() || "",
        image_url: image_url,
        products: products,
        pack_price: packData.pack_price,
        sale_starts_at: packData.sale_starts_at,
        sale_expired_at: packData.sale_expired_at,
        pack_sale_price: packData.pack_sale_price || null,
        pack_type: packData.pack_type || "routine",
        status:
          packData.status !== undefined
            ? this._parseBoolean(packData.status)
            : true,
        is_featured: this._parseBoolean(packData.is_featured) || false,
        stock_status: packData.stock_status || "in_stock",
        quantity_available: packData.quantity_available || 0,
        category: packData.category || null,
        tags: tags,
      });

      await pack.save();

      // Log activity
      admin.logActivity("pack_created", `Created pack: ${pack.titre}`);
      await admin.save();

      // Populate pack before returning
      await pack.populate([
        {
          path: "products.product",
          select: "title slug variants subtitle",
        },
        {
          path: "category",
          select: "titre slug image_url",
        },
      ]);

      return new PackCreatedResponseDTO(pack);
    } catch (error) {
      // Clean up uploaded images on error
      if (processedFiles && processedFiles.length > 0) {
        const imageUrls = processedFiles.map((f) => f.url);
        await deleteImages(imageUrls);
      }

      if (error instanceof ErrorResponseDTO) {
        throw error;
      }

      if (error.name === "ValidationError") {
        throw new ErrorResponseDTO(
          "Invalid pack data",
          400,
          Object.values(error.errors).map((err) => ({
            field: err.path,
            message: err.message,
          }))
        );
      }

      if (error.code === 11000) {
        throw new ErrorResponseDTO("A pack with this slug already exists", 400);
      }

      console.error("Create pack error:", error);
      throw new ErrorResponseDTO("An error occurred while creating pack", 500);
    }
  }

  /**
   * Update pack with image upload
   */
  async updatePack(packId, updateData, processedFiles, adminId) {
    try {
      const admin = await Admin.findById(adminId).select("+activityLogs");

      if (!admin) {
        throw new ErrorResponseDTO("Admin not found", 404);
      }

      const pack = await Pack.findById(packId);

      if (!pack) {
        throw new ErrorResponseDTO("Pack not found", 404);
      }

      // Store images to be deleted
      const imagesToDelete = [];

      // Verify products if provided
      if (updateData.products) {
        const products = this._parseArray(updateData.products);
        const productIds = products.map((p) => p.product);
        const existingProducts = await Product.find({
          _id: { $in: productIds },
        });

        if (existingProducts.length !== productIds.length) {
          // Clean up newly uploaded images on error
          if (processedFiles && processedFiles.length > 0) {
            const imageUrls = processedFiles.map((f) => f.url);
            await deleteImages(imageUrls);
          }
          throw new ErrorResponseDTO("One or more products not found", 404);
        }

        pack.products = products;
      }

      // Verify category if provided
      if (updateData.category) {
        const category = await Category.findById(updateData.category);
        if (!category) {
          // Clean up newly uploaded images on error
          if (processedFiles && processedFiles.length > 0) {
            const imageUrls = processedFiles.map((f) => f.url);
            await deleteImages(imageUrls);
          }
          throw new ErrorResponseDTO("Category not found", 404);
        }
        pack.category = updateData.category;
      }

      // Update basic fields
      if (updateData.titre) pack.titre = updateData.titre.trim();
      if (updateData.label !== undefined) pack.label = updateData.label.trim();
      if (updateData.short_description !== undefined)
        pack.short_description = updateData.short_description.trim();
      if (updateData.description !== undefined)
        pack.description = updateData.description.trim();

      // Handle image updates
      let deletedImageUrls = [];
      if (updateData.deletedImages) {
        deletedImageUrls = this._parseArray(updateData.deletedImages);
        imagesToDelete.push(...deletedImageUrls);
      }

      // Process images
      if (processedFiles && processedFiles.length > 0) {
        // Add new images
        const newImages = processedFiles.map((file, index) => ({
          url: file.url,
          alt: `${pack.titre} - Image ${pack.image_url.length + index + 1}`,
          isPrimary: pack.image_url.length === 0 && index === 0, // First image is primary if no existing images
        }));

        // Remove deleted images from existing images
        let existingImages = pack.image_url.filter(
          (img) => !deletedImageUrls.includes(img.url)
        );

        // Combine existing and new images
        pack.image_url = [...existingImages, ...newImages];
      } else if (deletedImageUrls.length > 0) {
        // Only deleting images, no new uploads
        pack.image_url = pack.image_url.filter(
          (img) => !deletedImageUrls.includes(img.url)
        );
      }

      // Ensure at least one image remains
      if (pack.image_url.length === 0) {
        throw new ErrorResponseDTO("Pack must have at least one image", 400);
      }

      // Ensure at least one image is marked as primary
      const hasPrimary = pack.image_url.some((img) => img.isPrimary);
      if (!hasPrimary && pack.image_url.length > 0) {
        pack.image_url[0].isPrimary = true;
      }

      // Update pricing
      if (updateData.pack_price !== undefined)
        pack.pack_price = updateData.pack_price;
      if (updateData.pack_sale_price !== undefined)
        pack.pack_sale_price = updateData.pack_sale_price;

      // Update other fields
      if (updateData.pack_type) pack.pack_type = updateData.pack_type;
      if (updateData.status !== undefined)
        pack.status = this._parseBoolean(updateData.status);
      if (updateData.is_featured !== undefined)
        pack.is_featured = this._parseBoolean(updateData.is_featured);
      if (updateData.stock_status) pack.stock_status = updateData.stock_status;
      if (updateData.quantity_available !== undefined)
        pack.quantity_available = updateData.quantity_available;
      if (updateData.tags) pack.tags = this._parseArray(updateData.tags);

      await pack.save();

      // Clean up deleted images
      if (imagesToDelete.length > 0) {
        await deleteImages(imagesToDelete);
      }

      // Log activity
      admin.logActivity("pack_updated", `Updated pack: ${pack.titre}`);
      await admin.save();

      // Populate pack before returning
      await pack.populate([
        {
          path: "products.product",
          select: "title slug variants subtitle",
        },
        {
          path: "category",
          select: "titre slug image_url",
        },
      ]);

      return new PackUpdatedResponseDTO(pack);
    } catch (error) {
      // Clean up newly uploaded images on error
      if (processedFiles && processedFiles.length > 0) {
        const imageUrls = processedFiles.map((f) => f.url);
        await deleteImages(imageUrls);
      }

      if (error instanceof ErrorResponseDTO) {
        throw error;
      }

      if (error.name === "ValidationError") {
        throw new ErrorResponseDTO(
          "Invalid pack data",
          400,
          Object.values(error.errors).map((err) => ({
            field: err.path,
            message: err.message,
          }))
        );
      }

      if (error.code === 11000) {
        throw new ErrorResponseDTO("A pack with this slug already exists", 400);
      }

      console.error("Update pack error:", error);
      throw new ErrorResponseDTO("An error occurred while updating pack", 500);
    }
  }

  /**
   * Delete pack
   */
  async deletePack(packId, adminId) {
    try {
      const admin = await Admin.findById(adminId).select("+activityLogs");

      if (!admin) {
        throw new ErrorResponseDTO("Admin not found", 404);
      }

      const pack = await Pack.findById(packId);

      if (!pack) {
        throw new ErrorResponseDTO("Pack not found", 404);
      }

      // Collect all images for cleanup
      const imageUrls = pack.image_url.map((img) => img.url);

      // Store pack title before deletion
      const packTitle = pack.titre;

      await pack.deleteOne();

      // Clean up images
      if (imageUrls.length > 0) {
        await deleteImages(imageUrls);
      }

      // Log activity
      admin.logActivity("pack_deleted", `Deleted pack: ${packTitle}`);
      await admin.save();

      return new PackDeletedResponseDTO();
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Delete pack error:", error);
      throw new ErrorResponseDTO("An error occurred while deleting pack", 500);
    }
  }

  /**
   * Toggle pack status
   */
  async togglePackStatus(packId, adminId) {
    try {
      const admin = await Admin.findById(adminId).select("+activityLogs");

      if (!admin) {
        throw new ErrorResponseDTO("Admin not found", 404);
      }

      const pack = await Pack.findById(packId);

      if (!pack) {
        throw new ErrorResponseDTO("Pack not found", 404);
      }

      pack.status = !pack.status;
      await pack.save();

      const message = `Pack ${
        pack.status ? "activated" : "deactivated"
      } successfully`;

      // Log activity
      admin.logActivity(
        "pack_status_toggled",
        `${pack.status ? "Activated" : "Deactivated"} pack: ${pack.titre}`
      );
      await admin.save();

      return new PackStatusToggleResponseDTO(pack, message);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Toggle pack status error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while toggling pack status",
        500
      );
    }
  }

  /**
   * Toggle pack featured status
   */
  async togglePackFeatured(packId, adminId) {
    try {
      const admin = await Admin.findById(adminId).select("+activityLogs");

      if (!admin) {
        throw new ErrorResponseDTO("Admin not found", 404);
      }

      const pack = await Pack.findById(packId);

      if (!pack) {
        throw new ErrorResponseDTO("Pack not found", 404);
      }

      pack.is_featured = !pack.is_featured;
      await pack.save();

      const message = `Pack ${
        pack.is_featured ? "marked as featured" : "unmarked as featured"
      }`;

      // Log activity
      admin.logActivity(
        "pack_featured_toggled",
        `${pack.is_featured ? "Marked" : "Unmarked"} pack as featured: ${
          pack.titre
        }`
      );
      await admin.save();

      return new PackFeaturedToggleResponseDTO(pack, message);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        throw error;
      }
      console.error("Toggle pack featured error:", error);
      throw new ErrorResponseDTO(
        "An error occurred while toggling pack featured status",
        500
      );
    }
  }

  async createSubCategory(subcategoryData) {
    try {
      // Verify parent category exists
      const category = await Category.findById(subcategoryData.category);

      if (!category) {
        const error = new Error("Catégorie parente non trouvée");
        error.statusCode = 404;
        throw error;
      }

      const subcategory = await SubCategory.create(subcategoryData);
      await subcategory.populate("category", "titre slug image_url");

      return new SubCategoryDTO(subcategory);
    } catch (error) {
      if (error.code === 11000) {
        throw new Error("Une sous-catégorie avec ce slug existe déjà");
      }
      throw error;
    }
  }

  async updateSubCategory(id, updateData) {
    try {
      // Check if subcategory exists
      let subcategory = await SubCategory.findById(id);

      if (!subcategory) {
        const error = new Error("Sous-catégorie non trouvée");
        error.statusCode = 404;
        throw error;
      }

      // If parent category changes, verify it exists
      if (
        updateData.category &&
        updateData.category !== subcategory.category.toString()
      ) {
        const category = await Category.findById(updateData.category);

        if (!category) {
          const error = new Error("Catégorie parente non trouvée");
          error.statusCode = 404;
          throw error;
        }
      }

      // Update subcategory
      subcategory = await SubCategory.findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true,
      }).populate("category", "titre slug image_url");

      return new SubCategoryDTO(subcategory);
    } catch (error) {
      if (error.code === 11000) {
        throw new Error("Une sous-catégorie avec ce slug existe déjà");
      }
      throw error;
    }
  }

  async deleteSubCategory(id) {
    const subcategory = await SubCategory.findById(id);

    if (!subcategory) {
      const error = new Error("Sous-catégorie non trouvée");
      error.statusCode = 404;
      throw error;
    }

    // Check if there are products in this subcategory
    const productsCount = await Product.countDocuments({ subcategory: id });

    if (productsCount > 0) {
      const error = new Error(
        `Impossible de supprimer cette sous-catégorie. Elle contient ${productsCount} produit(s). Veuillez d'abord supprimer ou déplacer les produits.`
      );
      error.statusCode = 400;
      throw error;
    }

    await subcategory.deleteOne();
  }

  // ========== HELPER METHODS ==========
  _parseBoolean(value) {
    if (typeof value === "boolean") return value;
    if (typeof value === "string") {
      return value.toLowerCase() === "true";
    }
    return Boolean(value);
  }

  _parseArray(value) {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    try {
      return JSON.parse(value);
    } catch (e) {
      return [];
    }
  }
  _parseVariants(variantsData) {
    let variants;
    try {
      variants =
        typeof variantsData === "string"
          ? JSON.parse(variantsData)
          : variantsData;
    } catch (e) {
      throw new ErrorResponseDTO("Invalid variants format", 400);
    }

    if (!Array.isArray(variants) || variants.length === 0) {
      throw new ErrorResponseDTO("At least one variant is required", 400);
    }

    return variants;
  }

  _mapImagesToVariants(variants, processedFiles, productTitle) {
    // If no files, throw error
    if (!processedFiles || processedFiles.length === 0) {
      throw new ErrorResponseDTO("At least one image is required", 400);
    }

    const imagesByVariant = {};

    // Group files by variant index from fieldname
    processedFiles.forEach((file) => {
      // Extract variant index from fieldname pattern: images[0], images[1], etc.
      const match = file.fieldname.match(/images\[(\d+)\]/);

      if (match) {
        const variantIndex = parseInt(match[1]);

        // Initialize array if doesn't exist
        if (!imagesByVariant[variantIndex]) {
          imagesByVariant[variantIndex] = [];
        }

        imagesByVariant[variantIndex].push(file);
      } else {
        console.warn(
          `Skipping file with invalid fieldname format: ${file.fieldname}`
        );
      }
    });

    // Validate: check that we have images for all variants
    const missingVariants = [];
    variants.forEach((variant, index) => {
      if (!imagesByVariant[index] || imagesByVariant[index].length === 0) {
        missingVariants.push(`Variant ${index}: ${variant.color_name}`);
      }
    });

    if (missingVariants.length > 0) {
      throw new ErrorResponseDTO(
        `Missing images for the following variants: ${missingVariants.join(
          ", "
        )}. ` +
          `Each variant must have at least one image with fieldname format: images[index]`,
        400
      );
    }

    // Map images to each variant
    return variants.map((variant, index) => {
      const variantImages = imagesByVariant[index];

      return {
        ...variant,
        imgs: variantImages.map((file, imgIndex) => ({
          url: file.url,
          alt: `${productTitle} - ${variant.color_name} - Image ${
            imgIndex + 1
          }`,
          isPrimary: imgIndex === 0,
        })),
      };
    });
  }

  _processVariantImagesForUpdate(
    variants,
    processedFiles,
    oldVariants,
    deletedImageUrls,
    productTitle
  ) {
    // Group new uploaded files by variant index
    const newImagesByVariant = {};

    if (processedFiles && processedFiles.length > 0) {
      processedFiles.forEach((file) => {
        const match = file.fieldname.match(/images\[(\d+)\]/);
        if (match) {
          const variantIndex = parseInt(match[1]);
          if (!newImagesByVariant[variantIndex]) {
            newImagesByVariant[variantIndex] = [];
          }
          newImagesByVariant[variantIndex].push(file);
        }
      });
    }

    return variants.map((variant, index) => {
      // Three sources of images for this variant:
      // 1. Images already in the variant data (existing URLs or reordered)
      // 2. New uploaded images
      // 3. Old variant images (if no imgs specified in variant data)

      let finalImages = [];

      // Check if variant has imgs property (user is explicitly managing images)
      if (variant.imgs && Array.isArray(variant.imgs)) {
        // User provided imgs array - this could be:
        // - Reordered existing images
        // - Mix of existing and placeholders for new images

        variant.imgs.forEach((img, imgIndex) => {
          if (typeof img === "string") {
            // It's a URL (existing image)
            // Only keep it if it's not in deletedImages
            if (!deletedImageUrls.includes(img)) {
              finalImages.push({
                url: img,
                alt: `${productTitle} - ${variant.color_name} - Image ${
                  imgIndex + 1
                }`,
                isPrimary: imgIndex === 0,
              });
            }
          } else if (img && typeof img === "object" && img.url) {
            // It's already an image object
            // Only keep it if it's not in deletedImages
            if (!deletedImageUrls.includes(img.url)) {
              finalImages.push({
                url: img.url,
                alt:
                  img.alt ||
                  `${productTitle} - ${variant.color_name} - Image ${
                    imgIndex + 1
                  }`,
                isPrimary: imgIndex === 0,
              });
            }
          } else if (img === "NEW_IMAGE" || img === null || img === "") {
            // Placeholder for new image - will be filled from newImagesByVariant
            // This is handled after the loop
          }
        });

        // Add new uploaded images for this variant
        const newImages = newImagesByVariant[index] || [];
        newImages.forEach((file, imgIndex) => {
          finalImages.push({
            url: file.url,
            alt: `${productTitle} - ${variant.color_name} - Image ${
              finalImages.length + 1
            }`,
            isPrimary: finalImages.length === 0, // First image is primary
          });
        });
      } else {
        // No imgs property in variant data
        // Keep existing images from old variant (minus deleted ones)

        const oldVariant = oldVariants[index];
        if (oldVariant && oldVariant.imgs) {
          oldVariant.imgs.forEach((img) => {
            if (!deletedImageUrls.includes(img.url)) {
              finalImages.push(img);
            }
          });
        }

        // Add new uploaded images
        const newImages = newImagesByVariant[index] || [];
        newImages.forEach((file, imgIndex) => {
          finalImages.push({
            url: file.url,
            alt: `${productTitle} - ${variant.color_name} - Image ${
              finalImages.length + 1
            }`,
            isPrimary: finalImages.length === 0,
          });
        });
      }

      // Update isPrimary flags (first image should always be primary)
      finalImages = finalImages.map((img, idx) => ({
        ...img,
        isPrimary: idx === 0,
      }));

      // Validate that variant has at least one image
      if (finalImages.length === 0) {
        throw new ErrorResponseDTO(
          `Variant at index ${index} (${variant.color_name}) must have at least one image`,
          400
        );
      }

      return {
        color: variant.color,
        color_name: variant.color_name,
        sku: variant.sku,
        quantity: variant.quantity,
        price: variant.price,
        sale_price: variant.sale_price || null,
        sale_starts_at: variant.sale_starts_at || null,
        sale_expired_at: variant.sale_expired_at || null,
        imgs: finalImages,
      };
    });
  }

  /**
   * Add new images to existing variants without changing variant data
   */
  _addNewImagesToExistingVariants(
    oldVariants,
    processedFiles,
    deletedImageUrls,
    productTitle
  ) {
    // Group new files by variant index
    const newImagesByVariant = {};

    processedFiles.forEach((file) => {
      const match = file.fieldname.match(/images\[(\d+)\]/);
      if (match) {
        const variantIndex = parseInt(match[1]);
        if (!newImagesByVariant[variantIndex]) {
          newImagesByVariant[variantIndex] = [];
        }
        newImagesByVariant[variantIndex].push(file);
      }
    });

    return oldVariants.map((variant, index) => {
      let images = [...variant.imgs];

      // Remove deleted images
      if (deletedImageUrls.length > 0) {
        images = images.filter((img) => !deletedImageUrls.includes(img.url));
      }

      // Add new images
      const newImages = newImagesByVariant[index] || [];
      newImages.forEach((file) => {
        images.push({
          url: file.url,
          alt: `${productTitle} - ${variant.color_name} - Image ${
            images.length + 1
          }`,
          isPrimary: images.length === 0,
        });
      });

      // Update isPrimary flags
      images = images.map((img, idx) => ({
        ...img,
        isPrimary: idx === 0,
      }));

      if (images.length === 0) {
        throw new ErrorResponseDTO(
          `Variant at index ${index} (${variant.color_name}) must have at least one image`,
          400
        );
      }

      return {
        ...variant.toObject(),
        imgs: images,
      };
    });
  }

  /**
   * Remove specific images from variants
   */
  _removeImagesFromVariants(oldVariants, deletedImageUrls) {
    return oldVariants.map((variant, index) => {
      let images = variant.imgs.filter(
        (img) => !deletedImageUrls.includes(img.url)
      );

      // Update isPrimary flags
      images = images.map((img, idx) => ({
        ...img,
        isPrimary: idx === 0,
      }));

      if (images.length === 0) {
        throw new ErrorResponseDTO(
          `Variant at index ${index} (${variant.color_name}) must have at least one image after deletion`,
          400
        );
      }

      return {
        ...variant.toObject(),
        imgs: images,
      };
    });
  }

  _parseBoolean(value) {
    return value === "true" || value === true;
  }

  _parseArray(value) {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    try {
      return JSON.parse(value);
    } catch (e) {
      return [];
    }
  }
}

module.exports = new AdminService();
