const User = require("../models/UserModel");
const Product = require("../models/ProductModel");
const bcrypt = require("bcrypt");
const tokenUtils = require("../utils/tokenUtils");
const emailService = require("./emailService");
const ErrorResponseDTO = require("../dto/ErrorResponseDTO");
const {
  AuthResponseDTO,
  UserResponseDTO,
  UserProfileResponseDTO,
  AddressResponseDTO,
  AddressListResponseDTO,
  WishlistItemResponseDTO,
  WishlistResponseDTO,
} = require("../dto/UserDTOs");
const Pack = require("../models/PackModel");
const {
  addPresignedUrlsToProducts,
  addPresignedUrlsToPacks,
} = require("../middleware/upload");
class UserService {
  // ========== AUTHENTICATION ==========

  async register(registerDTO) {
    const emailExists = await User.findOne({ email: registerDTO.email });
    if (emailExists) {
      throw new ErrorResponseDTO("Email already exists", 422);
    }

    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(registerDTO.password, salt);

    const user = new User({
      email: registerDTO.email,
      password: hashedPassword,
      isNotified: registerDTO.isNotified || false,
    });

    // Generate email verification code
    const verificationCode = user.createEmailVerificationToken();
    await user.save();

    // Send verification email
    try {
      await emailService.sendEmailVerificationCode(
        user.email,
        verificationCode
      );
    } catch (error) {
      console.error("Error sending verification email:", error);
      // Don't fail registration if email fails
    }

    return new UserResponseDTO(user);
  }

  async login(loginDTO, userAgent, ipAddress) {
    const user = await User.findOne({ email: loginDTO.email }).select(
      "+password"
    );

    if (!user) {
      throw new ErrorResponseDTO("Invalid credentials", 401);
    }

    if (user.isLocked) {
      const lockTimeRemaining = Math.ceil(
        (user.lockUntil - Date.now()) / 1000 / 60
      );
      throw new ErrorResponseDTO(
        `Account is locked. Try again in ${lockTimeRemaining} minutes`,
        423,
        { lockUntil: user.lockUntil }
      );
    }

    if (!user.isActive) {
      throw new ErrorResponseDTO("Account is deactivated", 403);
    }

    const isPasswordValid = await bcrypt.compare(
      loginDTO.password,
      user.password
    );

    if (!isPasswordValid) {
      await user.incLoginAttempts();
      throw new ErrorResponseDTO("Invalid credentials", 401);
    }

    if (user.failedLoginAttempts > 0) {
      await user.resetLoginAttempts();
    }

    // Check if email is verified
    if (!user.isEmailVerified) {
      // Generate new verification code and send email
      const verificationCode = user.createEmailVerificationToken();
      await user.save();

      try {
        await emailService.sendEmailVerificationCode(
          user.email,
          verificationCode
        );
      } catch (error) {
        console.error("Error sending verification email:", error);
      }

      throw new ErrorResponseDTO(
        "Email not verified. A new verification code has been sent to your email.",
        403,
        { requiresVerification: true, email: user.email }
      );
    }

    const accessToken = tokenUtils.generateAccessToken(user);
    const refreshToken = tokenUtils.generateRefreshToken(user);

    user.addRefreshToken(refreshToken, userAgent, ipAddress);
    user.lastLogin = new Date();
    await user.save();

    return {
      user,
      accessToken,
      refreshToken,
      response: new AuthResponseDTO(user, accessToken, refreshToken),
    };
  }

  async refreshAccessToken(refreshToken) {
    let decoded;
    try {
      decoded = tokenUtils.verifyRefreshToken(refreshToken);
    } catch (error) {
      throw new ErrorResponseDTO("Invalid or expired refresh token", 401);
    }

    const user = await User.findById(decoded.id);

    if (!user) {
      throw new ErrorResponseDTO("User not found", 401);
    }

    if (!user.isActive) {
      throw new ErrorResponseDTO("Account is deactivated", 403);
    }

    if (decoded.version !== user.tokenVersion) {
      throw new ErrorResponseDTO("Token has been revoked", 401);
    }

    if (!user.hasValidRefreshToken(refreshToken)) {
      throw new ErrorResponseDTO("Invalid or expired refresh token", 401);
    }

    const newAccessToken = tokenUtils.generateAccessToken(user);

    return {
      accessToken: newAccessToken,
      expiry: tokenUtils.getAccessTokenExpiry(),
    };
  }

  async logout(userId, refreshToken) {
    const user = await User.findById(userId);

    if (!user) {
      throw new ErrorResponseDTO("User not found", 404);
    }

    if (refreshToken) {
      user.removeRefreshToken(refreshToken);
      await user.save();
    }

    return { success: true, message: "Logged out successfully" };
  }

  async logoutAll(userId) {
    const user = await User.findById(userId);

    if (!user) {
      throw new ErrorResponseDTO("User not found", 404);
    }

    user.invalidateAllTokens();
    await user.save();

    return { success: true, message: "Logged out from all devices" };
  }

  // ========== PROFILE MANAGEMENT ==========

  async getProfile(userId) {
    const user = await User.findById(userId);

    if (!user) {
      throw new ErrorResponseDTO("User not found", 404);
    }

    return new UserProfileResponseDTO(user);
  }

  async updateProfile(userId, updateDTO) {
    const user = await User.findById(userId);

    if (!user) {
      throw new ErrorResponseDTO("User not found", 404);
    }

    // Update allowed fields
    if (updateDTO.firstName !== undefined) user.firstName = updateDTO.firstName;
    if (updateDTO.lastName !== undefined) user.lastName = updateDTO.lastName;
    if (updateDTO.phone !== undefined) user.phone = updateDTO.phone;
    if (updateDTO.isNotified !== undefined)
      user.isNotified = updateDTO.isNotified;

    await user.save();

    return new UserResponseDTO(user);
  }

  async changePassword(userId, oldPassword, newPassword, currentRefreshToken) {
    const user = await User.findById(userId).select("+password +refreshTokens");

    if (!user) {
      throw new ErrorResponseDTO("User not found", 404);
    }

    const isPasswordValid = await bcrypt.compare(oldPassword, user.password);
    if (!isPasswordValid) {
      throw new ErrorResponseDTO("Old password is incorrect", 401);
    }

    const salt = await bcrypt.genSalt(12);
    user.password = await bcrypt.hash(newPassword, salt);

    if (currentRefreshToken) {
      console.log("Current refresh token provided");
      const currentToken = user.refreshTokens.find(
        (t) => t.token === currentRefreshToken && t.expiresAt > new Date()
      );

      user.refreshTokens = [];

      if (currentToken) {
        user.refreshTokens = [currentToken];
      }
    } else {
      user.invalidateAllTokens();
    }

    await user.save();

    return {
      success: true,
      message:
        "Password changed successfully. All other devices have been logged out.",
    };
  }

  async requestPasswordReset(email) {
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      return {
        success: true,
        message:
          "If an account exists with this email, a reset code will be sent",
      };
    }

    const resetCode = user.createPasswordResetCode();
    await user.save({ validateBeforeSave: false });

    try {
      await emailService.sendPasswordResetCode(user.email, resetCode);

      return {
        success: true,
        message: "Password reset code sent to your email",
      };
    } catch (error) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;
      await user.save({ validateBeforeSave: false });

      throw new ErrorResponseDTO(
        "Error sending email. Please try again later",
        500
      );
    }
  }

  async resetPassword(code, newPassword) {
    const user = await User.findByResetCode(code);

    if (!user) {
      throw new ErrorResponseDTO("Invalid or expired reset code", 400);
    }

    const salt = await bcrypt.genSalt(12);
    user.password = await bcrypt.hash(newPassword, salt);

    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;

    user.invalidateAllTokens();

    await user.save();

    return {
      success: true,
      message:
        "Password reset successfully. Please login with your new password",
    };
  }

  async verifyEmail(code, userAgent, ipAddress) {
    const user = await User.findByVerificationCode(code);

    if (!user) {
      throw new ErrorResponseDTO("Invalid or expired verification code", 400);
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;

    // Generate tokens
    const accessToken = tokenUtils.generateAccessToken(user);
    const refreshToken = tokenUtils.generateRefreshToken(user);

    // Add refresh token to user
    user.addRefreshToken(refreshToken, userAgent, ipAddress);
    user.lastLogin = new Date();

    await user.save();

    return {
      user,
      accessToken,
      refreshToken,
      response: new AuthResponseDTO(user, accessToken, refreshToken),
    };
  }

  async resendVerificationEmail(userId) {
    const user = await User.findById(userId);

    if (!user) {
      throw new ErrorResponseDTO("User not found", 404);
    }

    if (user.isEmailVerified) {
      throw new ErrorResponseDTO("Email is already verified", 400);
    }

    const verificationCode = user.createEmailVerificationToken();
    await user.save({ validateBeforeSave: false });

    try {
      await emailService.sendEmailVerificationCode(
        user.email,
        verificationCode
      );

      return {
        success: true,
        message: "Verification code sent to your email",
      };
    } catch (error) {
      throw new ErrorResponseDTO(
        "Error sending email. Please try again later",
        500
      );
    }
  }

  // ========== ADDRESS MANAGEMENT ==========

  async getAddresses(userId) {
    const user = await User.findById(userId);

    if (!user) {
      throw new ErrorResponseDTO("User not found", 404);
    }

    return new AddressListResponseDTO(user.addresses);
  }

  async addAddress(userId, addressDTO) {
    const user = await User.findById(userId);

    if (!user) {
      throw new ErrorResponseDTO("User not found", 404);
    }

    user.addAddress(addressDTO);
    await user.save();
    const addedAddress = user.addresses[user.addresses.length - 1];

    return new AddressResponseDTO(addedAddress);
  }

  async updateAddress(userId, addressId, updateDTO) {
    const user = await User.findById(userId);

    if (!user) {
      throw new ErrorResponseDTO("User not found", 404);
    }

    try {
      await user.updateAddress(addressId, updateDTO);
      await user.save();
      const updatedAddress = user.addresses.id(addressId);

      return new AddressResponseDTO(updatedAddress);
    } catch (error) {
      throw new ErrorResponseDTO(error.message, 404);
    }
  }

  async deleteAddress(userId, addressId) {
    const user = await User.findById(userId);

    if (!user) {
      throw new ErrorResponseDTO("User not found", 404);
    }

    try {
      await user.removeAddress(addressId);
      await user.save();
      return {
        success: true,
        message: "Address deleted successfully",
      };
    } catch (error) {
      throw new ErrorResponseDTO(error.message, 404);
    }
  }

  async setDefaultAddress(userId, addressId) {
    const user = await User.findById(userId);

    if (!user) {
      throw new ErrorResponseDTO("User not found", 404);
    }

    try {
      await user.setDefaultAddress(addressId);
      await user.save();
      const defaultAddress = user.addresses.id(addressId);

      return new AddressResponseDTO(defaultAddress);
    } catch (error) {
      throw new ErrorResponseDTO(error.message, 404);
    }
  }

  // ========== WISHLIST MANAGEMENT ==========

  async getWishlist(userId) {
    const user = await User.findById(userId);

    if (!user) {
      throw new ErrorResponseDTO("User not found", 404);
    }

    if (user.wishlist.length === 0) {
      return new WishlistResponseDTO([], [], []);
    }

    // Separate product and pack items
    const productItems = user.wishlist.filter(
      (item) => item.itemType === "product"
    );
    const packItems = user.wishlist.filter((item) => item.itemType === "pack");

    // Fetch products
    const productIds = productItems.map((item) => item.product);
    const products =
      productIds.length > 0
        ? await Product.find({ _id: { $in: productIds } })
        : [];
    const productsWithUrls = await addPresignedUrlsToProducts(products);
    // Fetch packs
    const packIds = packItems.map((item) => item.pack);
    const packs =
      packIds.length > 0
        ? await Pack.find({ _id: { $in: packIds } }).populate({
            path: "products.product",
            select: "title slug variants subcategory",
            populate: {
              path: "subcategory",
              select: "titre slug",
            },
          })
        : [];

    const packsWithUrls = await addPresignedUrlsToPacks(packs);
    return new WishlistResponseDTO(
      user.wishlist,
      productsWithUrls,
      packsWithUrls
    );
  }

  async addProductToWishlist(userId, productId) {
    const user = await User.findById(userId);

    if (!user) {
      throw new ErrorResponseDTO("User not found", 404);
    }

    const product = await Product.findById(productId);

    if (!product) {
      throw new ErrorResponseDTO("Product not found", 404);
    }

    try {
      await user.addProductToWishlist(productId);
      await user.save();
      const addedItem = user.wishlist[user.wishlist.length - 1];

      return new WishlistItemResponseDTO(addedItem, product, null);
    } catch (error) {
      throw new ErrorResponseDTO(error.message, 400);
    }
  }

  async addPackToWishlist(userId, packId) {
    const user = await User.findById(userId);

    if (!user) {
      throw new ErrorResponseDTO("User not found", 404);
    }

    const pack = await Pack.findById(packId).populate({
      path: "products.product",
      select: "title slug variants subcategory",
    });

    if (!pack) {
      throw new ErrorResponseDTO("Pack not found", 404);
    }

    try {
      await user.addPackToWishlist(packId);
      await user.save();
      const addedItem = user.wishlist[user.wishlist.length - 1];

      return new WishlistItemResponseDTO(addedItem, null, pack);
    } catch (error) {
      throw new ErrorResponseDTO(error.message, 400);
    }
  }

  async removeProductFromWishlist(userId, productId, variantId) {
    const user = await User.findById(userId);

    if (!user) {
      throw new ErrorResponseDTO("User not found", 404);
    }

    user.removeProductFromWishlist(productId, variantId);
    await user.save();

    return {
      success: true,
      message: "Product removed from wishlist",
    };
  }

  async removePackFromWishlist(userId, packId) {
    const user = await User.findById(userId);

    if (!user) {
      throw new ErrorResponseDTO("User not found", 404);
    }

    user.removePackFromWishlist(packId);
    await user.save();

    return {
      success: true,
      message: "Pack removed from wishlist",
    };
  }

  async addToWishlist(userId, productId, variantId) {
    return this.addProductToWishlist(userId, productId, variantId);
  }

  async removeFromWishlist(userId, productId, variantId) {
    return this.removeProductFromWishlist(userId, productId, variantId);
  }
  async clearWishlist(userId) {
    const user = await User.findById(userId);

    if (!user) {
      throw new ErrorResponseDTO("User not found", 404);
    }

    await user.clearWishlist();
    await user.save();

    return {
      success: true,
      message: "Wishlist cleared successfully",
    };
  }

  // ========== SESSION MANAGEMENT ==========

  async getActiveSessions(userId) {
    const user = await User.findById(userId).select("refreshTokens");

    if (!user) {
      throw new ErrorResponseDTO("User not found", 404);
    }

    const activeSessions = user.refreshTokens
      .filter((token) => token.expiresAt > new Date())
      .map((token) => ({
        createdAt: token.createdAt,
        expiresAt: token.expiresAt,
        userAgent: token.userAgent,
        ipAddress: token.ipAddress,
      }));

    return {
      success: true,
      sessions: activeSessions,
    };
  }
}

module.exports = new UserService();
