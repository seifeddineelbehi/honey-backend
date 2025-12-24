const adminService = require("../services/adminService");
const ErrorResponseDTO = require("../dto/ErrorResponseDTO");

class AdminController {
  // ========== AUTHENTICATION ==========
  async registerAdmin(req, res) {
    try {
      const userAgent = req.headers["user-agent"];
      const ipAddress = req.ip || req.connection.remoteAddress;

      const result = await adminService.registerAdmin(
        req.validatedData,
        userAgent,
        ipAddress
      );

      return res.status(201).json(result.response);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Admin registration error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred during registration", 500)
        );
    }
  }

  async login(req, res) {
    try {
      const userAgent = req.headers["user-agent"];
      const ipAddress = req.ip || req.connection.remoteAddress;
      const result = await adminService.login(
        req.validatedData,
        userAgent,
        ipAddress
      );

      res.cookie("adminRefreshToken", result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: "/",
        signed: true,
      });

      return res.status(200).json(result.response);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Admin login error:", error);
      return res
        .status(500)
        .json(new ErrorResponseDTO("An error occurred during login", 500));
    }
  }

  async refreshToken(req, res) {
    try {
      const refreshToken =
        req.signedCookies?.adminRefreshToken || req.body?.adminRefreshToken;

      if (!refreshToken) {
        return res
          .status(401)
          .json(new ErrorResponseDTO("Refresh token not found", 401));
      }

      const result = await adminService.refreshAccessToken(refreshToken);

      return res.status(200).json({
        success: true,
        accessToken: `Bearer ${result.accessToken}`,
        accessTokenExpiry: result.expiry.toISOString(),
      });
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Admin token refresh error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while refreshing token", 500)
        );
    }
  }

  async logout(req, res) {
    try {
      const refreshToken =
        req.signedCookies?.adminRefreshToken || req.body?.adminRefreshToken;
      const adminId = req.admin.id;

      await adminService.logout(adminId, refreshToken);

      res.clearCookie("adminRefreshToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/",
        signed: true,
      });

      return res.status(200).json({
        success: true,
        message: "Logged out successfully",
      });
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Admin logout error:", error);
      return res
        .status(500)
        .json(new ErrorResponseDTO("An error occurred during logout", 500));
    }
  }

  // ========== ADMIN MANAGEMENT ==========

  async getAllAdmins(req, res) {
    try {
      const { page = 1, limit = 20, ...filters } = req.query;

      const result = await adminService.getAllAdmins(
        parseInt(page),
        parseInt(limit),
        filters
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get all admins error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching admins", 500)
        );
    }
  }

  async getAdminProfile(req, res) {
    try {
      const adminId = req.admin.id;
      const result = await adminService.getAdminProfile(adminId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get admin profile error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching profile", 500)
        );
    }
  }

  async updateAdmin(req, res) {
    try {
      const superAdminId = req.admin.id;
      const { adminId } = req.params;

      const result = await adminService.updateAdmin(
        superAdminId,
        adminId,
        req.validatedData
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Update admin error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while updating admin", 500)
        );
    }
  }

  async deleteAdmin(req, res) {
    try {
      const superAdminId = req.admin.id;
      const { adminId } = req.params;

      const result = await adminService.deleteAdmin(superAdminId, adminId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Delete admin error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while deleting admin", 500)
        );
    }
  }

  // ========== PASSWORD MANAGEMENT ==========

  async changePassword(req, res) {
    try {
      const adminId = req.admin.id;
      const { oldPassword, newPassword } = req.validatedData;
      const refreshToken =
        req.signedCookies?.adminRefreshToken || req.body?.adminRefreshToken;

      const result = await adminService.changePassword(
        adminId,
        oldPassword,
        newPassword,
        refreshToken
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Change admin password error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while changing password", 500)
        );
    }
  }

  async forgotPassword(req, res) {
    try {
      const result = await adminService.requestPasswordReset(
        req.validatedData.email
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Admin forgot password error:", error);
      return res
        .status(500)
        .json(new ErrorResponseDTO("An error occurred", 500));
    }
  }

  async resetPassword(req, res) {
    try {
      const { code, newPassword } = req.validatedData;
      const result = await adminService.resetPassword(code, newPassword);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Admin reset password error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while resetting password",
            500
          )
        );
    }
  }

  // ========== DASHBOARD ==========

  async getDashboardStats(req, res) {
    try {
      const result = await adminService.getDashboardStats();

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get dashboard stats error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while fetching dashboard stats",
            500
          )
        );
    }
  }

  // ========== REVIEW MODERATION ==========

  async getPendingReviews(req, res) {
    try {
      const { page = 1, limit = 20 } = req.query;

      const result = await adminService.getPendingReviews(
        parseInt(page),
        parseInt(limit)
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get pending reviews error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while fetching pending reviews",
            500
          )
        );
    }
  }

  async getFlaggedReviews(req, res) {
    try {
      const { page = 1, limit = 20 } = req.query;

      const result = await adminService.getFlaggedReviews(
        parseInt(page),
        parseInt(limit)
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get flagged reviews error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while fetching flagged reviews",
            500
          )
        );
    }
  }

  async moderateReview(req, res) {
    try {
      const adminId = req.admin.id;
      const { reviewId } = req.params;

      const result = await adminService.moderateReview(
        adminId,
        reviewId,
        req.validatedData
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Moderate review error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while moderating review", 500)
        );
    }
  }

  async respondToReview(req, res) {
    try {
      const adminId = req.admin.id;
      const { reviewId } = req.params;
      const { responseText } = req.validatedData;

      const result = await adminService.respondToReview(
        adminId,
        reviewId,
        responseText
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Respond to review error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while responding to review",
            500
          )
        );
    }
  }

  // ========== ACTIVITY LOGS ==========

  async getActivityLogs(req, res) {
    try {
      const adminId = req.admin.id;
      const { page = 1, limit = 50 } = req.query;

      const result = await adminService.getActivityLogs(
        adminId,
        parseInt(page),
        parseInt(limit)
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get activity logs error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while fetching activity logs",
            500
          )
        );
    }
  }
  async getAllProducts(req, res) {
    try {
      const { page = 1, limit = 20, ...filters } = req.query;

      const result = await adminService.getAllProducts(
        filters,
        parseInt(page),
        parseInt(limit)
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get all products error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching products", 500)
        );
    }
  }

  async getProductById(req, res) {
    try {
      const { productId } = req.params;

      const result = await adminService.getProductById(productId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get product by ID error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching product", 500)
        );
    }
  }

  // ========== CREATE PRODUCT ==========

  async createProduct(req, res) {
    try {
      const adminId = req.admin.id;
      const result = await adminService.createProduct(
        req.validatedData,
        req.processedFiles,
        adminId
      );

      return res.status(201).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Create product error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while creating product", 500)
        );
    }
  }

  // ========== UPDATE PRODUCT ==========

  async updateProduct(req, res) {
    try {
      const { productId } = req.params;
      const adminId = req.admin._id;

      const result = await adminService.updateProduct(
        productId,
        req.body,
        req.processedFiles,
        adminId
      );

      // Log activity

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Update product error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while updating product", 500)
        );
    }
  }

  // ========== DELETE PRODUCT ==========

  async deleteProduct(req, res) {
    try {
      const { productId } = req.params;

      const result = await adminService.deleteProduct(productId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Delete product error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while deleting product", 500)
        );
    }
  }

  // ========== TOGGLE STATUS ==========

  async toggleProductStatus(req, res) {
    try {
      const { productId } = req.params;

      const result = await adminService.toggleProductStatus(productId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Toggle product status error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while toggling product status",
            500
          )
        );
    }
  }

  async toggleFeaturedStatus(req, res) {
    try {
      const { productId } = req.params;

      const result = await adminService.toggleFeaturedStatus(productId);
      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Toggle featured status error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while toggling featured status",
            500
          )
        );
    }
  }

  // ========== VARIANT MANAGEMENT ==========

  async updateVariant(req, res) {
    try {
      const { productId, variantId } = req.params;
      console.log("productId");
      console.log(req.params);

      const result = await adminService.updateVariant(
        productId,
        variantId,
        req.body
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Update variant error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while updating variant", 500)
        );
    }
  }

  async deleteVariant(req, res) {
    try {
      const { productId, variantId } = req.params;

      const result = await adminService.deleteVariant(productId, variantId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Delete variant error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while deleting variant", 500)
        );
    }
  }

  // ========== ORDERS MANAGEMENT ==========
  /**
   * Get all orders with advanced filtering
   * GET /api/admin/orders
   * Query params: page, limit, status, startDate, endDate, userId, isAnonymous, orderNumber, minAmount, maxAmount
   */
  async getAllOrders(req, res) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;

      const filters = {
        status: req.query.status,
        startDate: req.query.startDate,
        endDate: req.query.endDate,
        userId: req.query.userId,
        isAnonymous: req.query.isAnonymous,
        orderNumber: req.query.orderNumber,
        minAmount: req.query.minAmount,
        maxAmount: req.query.maxAmount,
      };

      const result = await adminService.getAllOrders(page, limit, filters);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get all orders error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching orders", 500)
        );
    }
  }

  /**
   * Get recent orders for dashboard
   * GET /api/admin/orders/recent
   * Query params: limit
   */
  async getRecentOrders(req, res) {
    try {
      const limit = parseInt(req.query.limit) || 20;

      const result = await adminService.getRecentOrders(limit);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get recent orders error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while fetching recent orders",
            500
          )
        );
    }
  }

  /**
   * Get orders by status
   * GET /api/admin/orders/status/:status
   * Query params: page, limit
   */
  async getOrdersByStatus(req, res) {
    try {
      const { status } = req.params;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;

      const result = await adminService.getOrdersByStatus(status, page, limit);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get orders by status error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching orders", 500)
        );
    }
  }

  /**
   * Get single order by ID
   * GET /api/admin/orders/:orderId
   */
  async getOrderById(req, res) {
    try {
      const { orderId } = req.params;

      const result = await adminService.getOrderById(orderId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get order by ID error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching order", 500)
        );
    }
  }

  /**
   * Update order status
   * PATCH /api/admin/orders/:orderId/status
   * Body: { status: string, reason?: string }
   */
  async updateOrderStatus(req, res) {
    try {
      const { orderId } = req.params;
      const { status, reason } = req.validatedData;
      const adminId = req.user.id;

      const result = await adminService.updateOrderStatus(
        adminId,
        orderId,
        status,
        reason
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Update order status error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while updating order status",
            500
          )
        );
    }
  }

  /**
   * Cancel order (admin)
   * POST /api/admin/orders/:orderId/cancel
   * Body: { reason: string }
   */
  async cancelOrder(req, res) {
    try {
      const { orderId } = req.params;
      const { reason } = req.validatedData;
      const adminId = req.user.id;

      const result = await adminService.cancelOrder(adminId, orderId, reason);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Cancel order error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while cancelling order", 500)
        );
    }
  }

  /**
   * Search orders with advanced filters
   * GET /api/admin/orders/search
   * Query params: q, status, startDate, endDate, minAmount, maxAmount, email, phone, page, limit
   */
  async searchOrders(req, res) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;

      const searchParams = {
        query: req.query.q,
        status: req.query.status,
        startDate: req.query.startDate,
        endDate: req.query.endDate,
        minAmount: req.query.minAmount,
        maxAmount: req.query.maxAmount,
        email: req.query.email,
        phone: req.query.phone,
      };

      const result = await adminService.searchOrders(searchParams, page, limit);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Search orders error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while searching orders", 500)
        );
    }
  }

  /**
   * Get overall order statistics
   * GET /api/admin/orders/stats/overall
   * Query params: startDate, endDate
   */
  async getOverallStats(req, res) {
    try {
      const { startDate, endDate } = req.query;

      const result = await adminService.getOverallOrderStats(
        startDate,
        endDate
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get overall stats error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while fetching statistics",
            500
          )
        );
    }
  }

  /**
   * Get statistics by date range for charts
   * GET /api/admin/orders/stats/by-date
   * Query params: startDate, endDate, groupBy (hour/day/week/month)
   */
  async getStatsByDateRange(req, res) {
    try {
      const { startDate, endDate, groupBy } = req.query;

      if (!startDate || !endDate) {
        return res
          .status(400)
          .json(
            new ErrorResponseDTO("Start date and end date are required", 400)
          );
      }

      const result = await adminService.getOrderStatsByDateRange(
        startDate,
        endDate,
        groupBy || "day"
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get stats by date range error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while fetching statistics",
            500
          )
        );
    }
  }

  async createCategory(req, res) {
    try {
      const imageFile = req.processedFiles?.[0] || null;

      const category = await adminService.createCategory(req.body, imageFile);

      res.status(201).json({
        success: true,
        message: "Catégorie créée avec succès",
        data: category,
      });
    } catch (error) {
      const statusCode = error.statusCode || 500;
      res.status(statusCode).json({
        success: false,
        message: error.message || "Erreur lors de la création de la catégorie",
      });
    }
  }

  async updateCategory(req, res) {
    try {
      const imageFile = req.processedFiles?.[0] || null;
      const category = await adminService.updateCategory(
        req.params.id,
        req.body,
        imageFile
      );

      res.status(200).json({
        success: true,
        message: "Catégorie mise à jour avec succès",
        data: category,
      });
    } catch (error) {
      const statusCode = error.statusCode || 500;
      res.status(statusCode).json({
        success: false,
        message:
          error.message || "Erreur lors de la mise à jour de la catégorie",
      });
    }
  }

  async deleteCategory(req, res) {
    try {
      const result = await adminService.deleteCategory(req.params.id);

      res.status(200).json(result);
    } catch (error) {
      const statusCode = error.statusCode || 500;
      res.status(statusCode).json({
        success: false,
        message:
          error.message || "Erreur lors de la suppression de la catégorie",
      });
    }
  }

  async createSubCategory(req, res) {
    try {
      const subcategory = await adminService.createSubCategory(req.body);

      res
        .status(201)
        .json(
          new SuccessResponseDTO(
            "Sous-catégorie créée avec succès",
            { subcategory },
            201
          )
        );
    } catch (error) {
      const statusCode = error.statusCode || 500;
      res
        .status(statusCode)
        .json(
          new ErrorResponseDTO(
            error.message || "Erreur lors de la création de la sous-catégorie",
            statusCode
          )
        );
    }
  }

  async updateSubCategory(req, res) {
    try {
      const subcategory = await adminService.updateSubCategory(
        req.params.id,
        req.body
      );

      res.status(200).json(
        new SuccessResponseDTO("Sous-catégorie mise à jour avec succès", {
          subcategory,
        })
      );
    } catch (error) {
      const statusCode = error.statusCode || 500;
      res
        .status(statusCode)
        .json(
          new ErrorResponseDTO(
            error.message ||
              "Erreur lors de la mise à jour de la sous-catégorie",
            statusCode
          )
        );
    }
  }

  async deleteSubCategory(req, res) {
    try {
      await adminService.deleteSubCategory(req.params.id);

      res
        .status(200)
        .json(
          new SuccessResponseDTO("Sous-catégorie supprimée avec succès", {})
        );
    } catch (error) {
      const statusCode = error.statusCode || 500;
      res
        .status(statusCode)
        .json(
          new ErrorResponseDTO(
            error.message ||
              "Erreur lors de la suppression de la sous-catégorie",
            statusCode
          )
        );
    }
  }

  async createHero(req, res) {
    try {
      const imageFile = req.processedFiles?.[0] || null;
      const hero = await adminService.createHero(req.body, imageFile);

      res.status(201).json({
        success: true,
        message: "Hero créé avec succès",
        data: hero,
      });
    } catch (error) {
      const statusCode = error.statusCode || 500;
      res.status(statusCode).json({
        success: false,
        message: error.message || "Erreur lors de la création du hero",
      });
    }
  }

  async updateHero(req, res) {
    try {
      const imageFile = req.processedFiles?.[0] || null;
      const hero = await adminService.updateHero(
        req.params.id,
        req.body,
        imageFile
      );

      res.status(200).json({
        success: true,
        message: "Hero mis à jour avec succès",
        data: hero,
      });
    } catch (error) {
      const statusCode = error.statusCode || 500;
      res.status(statusCode).json({
        success: false,
        message: error.message || "Erreur lors de la mise à jour du hero",
      });
    }
  }

  async setActiveHero(req, res) {
    const hero = await adminService.setActiveHero(req.params.id);

    if (!hero) {
      return res.status(404).json({
        success: false,
        message: "Hero non trouvé",
      });
    }

    res.status(200).json({
      success: true,
      message: "Hero activé avec succès",
      data: hero,
    });
  }

  async deleteHero(req, res) {
    try {
      const result = await adminService.deleteHero(req.params.id);

      res.status(200).json(result);
    } catch (error) {
      const statusCode = error.statusCode || 500;
      res.status(statusCode).json({
        success: false,
        message: error.message || "Erreur lors de la suppression du hero",
      });
    }
  }

  /**
   * Get all packs with filtering
   * GET /api/admin/packs
   * Query params: page, limit, status, pack_type, category, is_featured, search
   */
  async getAllPacks(req, res) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;

      const filters = {
        status: req.query.status,
        pack_type: req.query.pack_type,
        category: req.query.category,
        is_featured: req.query.is_featured,
        search: req.query.search,
      };

      const result = await adminService.getAllPacks(page, limit, filters);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get all packs error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching packs", 500)
        );
    }
  }

  /**
   * Get single pack by ID
   * GET /api/admin/packs/:id
   */
  async getPackById(req, res) {
    try {
      const { id } = req.params;

      const result = await adminService.getPackById(id);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get pack by ID error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching pack", 500)
        );
    }
  }

  /**
   * Create new pack with images
   * POST /api/admin/packs
   * Expects: multipart/form-data with images and pack data
   */
  async createPack(req, res) {
    try {
      const adminId = req.admin.id;
      console.log("Creating pack with data:", req.validatedData);
      const result = await adminService.createPack(
        req.validatedData,
        req.processedFiles,
        adminId
      );

      return res.status(201).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Create pack error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while creating pack", 500)
        );
    }
  }

  /**
   * Update pack with images
   * PUT /api/admin/packs/:id
   * Expects: multipart/form-data with optional new images and pack data
   */
  async updatePack(req, res) {
    try {
      const { id } = req.params;
      const adminId = req.admin.id;

      const result = await adminService.updatePack(
        id,
        req.validatedData,
        req.processedFiles,
        adminId
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Update pack error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while updating pack", 500)
        );
    }
  }

  /**
   * Delete pack
   * DELETE /api/admin/packs/:id
   */
  async deletePack(req, res) {
    try {
      const { id } = req.params;
      const adminId = req.admin.id;

      const result = await adminService.deletePack(id, adminId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Delete pack error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while deleting pack", 500)
        );
    }
  }

  /**
   * Toggle pack status
   * PATCH /api/admin/packs/:id/status
   */
  async togglePackStatus(req, res) {
    try {
      const { id } = req.params;
      const adminId = req.admin.id;

      const result = await adminService.togglePackStatus(id, adminId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Toggle pack status error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while toggling pack status",
            500
          )
        );
    }
  }

  /**
   * Toggle pack featured status
   * PATCH /api/admin/packs/:id/featured
   */
  async togglePackFeatured(req, res) {
    try {
      const { id } = req.params;
      const adminId = req.admin.id;

      const result = await adminService.togglePackFeatured(id, adminId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Toggle pack featured error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while toggling pack featured status",
            500
          )
        );
    }
  }
}

module.exports = new AdminController();
