const userService = require("../services/userService");
const ErrorResponseDTO = require("../dto/ErrorResponseDTO");
const { sign } = require("jsonwebtoken");

class UserController {
  // ========== AUTHENTICATION ==========

  async register(req, res) {
    try {
      const result = await userService.register(req.validatedData);
      return res.status(201).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Registration error:", error);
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

      const result = await userService.login(
        req.validatedData,
        userAgent,
        ipAddress
      );

      res.cookie("refreshToken", result.refreshToken, {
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
      console.error("Login error:", error);
      return res
        .status(500)
        .json(new ErrorResponseDTO("An error occurred during login", 500));
    }
  }

  async refreshToken(req, res) {
    try {
      const refreshToken =
        req.signedCookies?.refreshToken || req.body?.refreshToken;
      const result = await userService.refreshAccessToken(refreshToken);

      return res.status(200).json({
        success: true,
        accessToken: `Bearer ${result.accessToken}`,
        accessTokenExpiry: result.expiry.toISOString(),
      });
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Token refresh error:", error);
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
        req.signedCookies?.refreshToken || req.body?.refreshToken;
      const userId = req.user.id;

      await userService.logout(userId, refreshToken);

      res.clearCookie("refreshToken", {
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
      console.error("Logout error:", error);
      return res
        .status(500)
        .json(new ErrorResponseDTO("An error occurred during logout", 500));
    }
  }

  async logoutAll(req, res) {
    try {
      const userId = req.user.id;

      await userService.logoutAll(userId);

      res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/",
        signed: true,
      });

      return res.status(200).json({
        success: true,
        message: "Logged out from all devices",
      });
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Logout all error:", error);
      return res
        .status(500)
        .json(new ErrorResponseDTO("An error occurred during logout", 500));
    }
  }

  async verifyEmail(req, res) {
    try {
      const { code } = req.validatedData;
      const userAgent = req.headers["user-agent"];
      const ipAddress = req.ip || req.connection.remoteAddress;

      const result = await userService.verifyEmail(code, userAgent, ipAddress);

      res.cookie("refreshToken", result.refreshToken, {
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
      console.error("Email verification error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred during email verification",
            500
          )
        );
    }
  }

  // ========== PROFILE MANAGEMENT ==========

  async getProfile(req, res) {
    try {
      const userId = req.user.id;
      const result = await userService.getProfile(userId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get profile error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching profile", 500)
        );
    }
  }

  async updateProfile(req, res) {
    try {
      const userId = req.user.id;
      const result = await userService.updateProfile(userId, req.validatedData);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Update profile error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while updating profile", 500)
        );
    }
  }

  // ========== PASSWORD MANAGEMENT ==========

  async changePassword(req, res) {
    try {
      const userId = req.user.id;
      const { oldPassword, newPassword } = req.validatedData;
      const refreshToken =
        req.signedCookies?.refreshToken || req.body?.refreshToken;

      const result = await userService.changePassword(
        userId,
        oldPassword,
        newPassword,
        refreshToken
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Change password error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while changing password", 500)
        );
    }
  }

  async forgotPassword(req, res) {
    try {
      const result = await userService.requestPasswordReset(
        req.validatedData.email
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Forgot password error:", error);
      return res
        .status(500)
        .json(new ErrorResponseDTO("An error occurred", 500));
    }
  }

  async resetPassword(req, res) {
    try {
      const { code, newPassword } = req.validatedData;
      const result = await userService.resetPassword(code, newPassword);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Reset password error:", error);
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

  // ========== ADDRESS MANAGEMENT ==========

  async getAddresses(req, res) {
    try {
      const userId = req.user.id;
      const result = await userService.getAddresses(userId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get addresses error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while fetching addresses",
            500
          )
        );
    }
  }

  async addAddress(req, res) {
    try {
      const userId = req.user.id;
      const result = await userService.addAddress(userId, req.validatedData);

      return res.status(201).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Add address error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while adding address", 500)
        );
    }
  }

  async updateAddress(req, res) {
    try {
      const userId = req.user.id;
      const { addressId } = req.params;
      console.log("bbbbbbbbbbb");
      const result = await userService.updateAddress(
        userId,
        addressId,
        req.validatedData
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Update address error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while updating address", 500)
        );
    }
  }

  async deleteAddress(req, res) {
    try {
      const userId = req.user.id;
      const { addressId } = req.params;
      const result = await userService.deleteAddress(userId, addressId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Delete address error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while deleting address", 500)
        );
    }
  }

  async setDefaultAddress(req, res) {
    try {
      const userId = req.user.id;
      const { addressId } = req.params;
      const result = await userService.setDefaultAddress(userId, addressId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Set default address error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while setting default address",
            500
          )
        );
    }
  }

  // ========== WISHLIST MANAGEMENT ==========

  async getWishlist(req, res) {
    try {
      const userId = req.user.id;
      const result = await userService.getWishlist(userId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get wishlist error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching wishlist", 500)
        );
    }
  }

  async addProductToWishlist(req, res) {
    try {
      const userId = req.user.id;
      const { productId } = req.validatedData;
      const result = await userService.addProductToWishlist(userId, productId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Add product to wishlist error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while adding product to wishlist",
            500
          )
        );
    }
  }

  async addPackToWishlist(req, res) {
    try {
      const userId = req.user.id;
      const { packId } = req.validatedData;
      const result = await userService.addPackToWishlist(userId, packId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Add pack to wishlist error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while adding pack to wishlist",
            500
          )
        );
    }
  }

  async removeProductFromWishlist(req, res) {
    try {
      const userId = req.user.id;
      const { productId } = req.params;
      const result = await userService.removeProductFromWishlist(
        userId,
        productId
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Remove product from wishlist error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while removing product from wishlist",
            500
          )
        );
    }
  }

  async removePackFromWishlist(req, res) {
    try {
      const userId = req.user.id;
      const { packId } = req.params;
      const result = await userService.removePackFromWishlist(userId, packId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Remove pack from wishlist error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while removing pack from wishlist",
            500
          )
        );
    }
  }

  // Keep old method for backward compatibility
  async addToWishlist(req, res) {
    return this.addProductToWishlist(req, res);
  }

  async removeFromWishlist(req, res) {
    return this.removeProductFromWishlist(req, res);
  }

  async clearWishlist(req, res) {
    try {
      const userId = req.user.id;
      const result = await userService.clearWishlist(userId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Clear wishlist error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while clearing wishlist", 500)
        );
    }
  }

  // ========== SESSION MANAGEMENT ==========

  async getActiveSessions(req, res) {
    try {
      const userId = req.user.id;
      const result = await userService.getActiveSessions(userId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get sessions error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching sessions", 500)
        );
    }
  }
}

module.exports = new UserController();
