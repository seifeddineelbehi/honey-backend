const mongoose = require("mongoose");
const crypto = require("crypto");

// ========== SUB-SCHEMAS ==========

// Refresh Token Sub-Schema
const refreshTokenSchema = new mongoose.Schema(
  {
    token: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
    userAgent: String,
    ipAddress: String,
  },
  { _id: false }
);

// Address Sub-Schema
const addressSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
      maxlength: [50, "First name cannot exceed 50 characters"],
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
      maxlength: [50, "Last name cannot exceed 50 characters"],
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      match: [/^[0-9\s\-\+\(\)]+$/, "Please provide a valid phone number"],
    },
    address: {
      type: String,
      required: true,
      trim: true,
      maxlength: [200, "Address cannot exceed 200 characters"],
    },
    governorate: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    postalCode: {
      type: String,
      required: true,
      trim: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

// Wishlist Item Sub-Schema
// UPDATED: Removed variantId requirement for products
const wishlistItemSchema = new mongoose.Schema(
  {
    itemType: {
      type: String,
      enum: ["product", "pack"],
      required: true,
    },
    // For products (no variant needed)
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: function () {
        return this.itemType === "product";
      },
    },
    // For packs
    pack: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Pack",
      required: function () {
        return this.itemType === "pack";
      },
    },
    addedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

// ========== MAIN USER SCHEMA ==========

const UserSchema = new mongoose.Schema(
  {
    // ========== BASIC INFORMATION (REQUIRED AT SIGNUP) ==========
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      select: false,
      minlength: [6, "Password must be at least 6 characters"],
    },

    // ========== PROFILE INFORMATION (OPTIONAL - ADDED LATER) ==========
    firstName: {
      type: String,
      trim: true,
      maxlength: [50, "First name cannot exceed 50 characters"],
    },
    lastName: {
      type: String,
      trim: true,
      maxlength: [50, "Last name cannot exceed 50 characters"],
    },
    phone: {
      type: String,
      trim: true,
      match: [/^[0-9\s\-\+\(\)]+$/, "Please provide a valid phone number"],
    },

    isNotified: {
      type: Boolean,
      default: false,
    },

    // ========== AUTHENTICATION & SECURITY ==========
    tokenVersion: {
      type: Number,
      default: 0,
    },
    refreshTokens: [refreshTokenSchema],
    isActive: {
      type: Boolean,
      default: true,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationToken: {
      type: String,
      select: false,
    },
    emailVerificationExpires: {
      type: Date,
    },
    failedLoginAttempts: {
      type: Number,
      default: 0,
    },
    lockUntil: {
      type: Date,
    },
    resetPasswordToken: {
      type: String,
      select: false,
    },
    resetPasswordExpires: {
      type: Date,
    },
    lastLogin: {
      type: Date,
    },

    // ========== ADDRESSES ==========
    addresses: {
      type: [addressSchema],
      default: [],
      validate: {
        validator: function (addresses) {
          const defaultAddresses = addresses.filter((addr) => addr.isDefault);
          return defaultAddresses.length <= 1;
        },
        message: "Only one address can be set as default",
      },
    },

    // ========== WISHLIST ==========
    wishlist: {
      type: [wishlistItemSchema],
      default: [],
    },

    // ========== RELATIONS ==========
    orders: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Order",
        default: [],
      },
    ],
    reviews: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Review",
        default: [],
      },
    ],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ========== INDEXES ==========
UserSchema.index({ email: 1 });
UserSchema.index({ "refreshTokens.token": 1 });
UserSchema.index({ resetPasswordToken: 1 });
UserSchema.index({ emailVerificationToken: 1 });
UserSchema.index({ "wishlist.product": 1 });

// ========== VIRTUALS ==========

// Check if account is locked
UserSchema.virtual("isLocked").get(function () {
  return !!(this.lockUntil && this.lockUntil > Date.now());
});

// Get default address
UserSchema.virtual("defaultAddress").get(function () {
  return this.addresses.find((addr) => addr.isDefault) || null;
});

// Count wishlist items
UserSchema.virtual("wishlistCount").get(function () {
  return this.wishlist.length;
});

// Count addresses
UserSchema.virtual("addressCount").get(function () {
  return this.addresses.length;
});

// ========== AUTHENTICATION METHODS ==========

/**
 * Increments failed login attempts and locks account after 5 attempts
 * Lock duration: 30 minutes
 */
UserSchema.methods.incLoginAttempts = function () {
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $set: { failedLoginAttempts: 1 },
      $unset: { lockUntil: 1 },
    });
  }

  const updates = { $inc: { failedLoginAttempts: 1 } };
  const maxAttempts = 5;
  const lockTime = 30 * 60 * 1000; // 30 minutes

  if (this.failedLoginAttempts + 1 >= maxAttempts && !this.isLocked) {
    updates.$set = { lockUntil: Date.now() + lockTime };
  }

  return this.updateOne(updates);
};

/**
 * Resets failed login attempts counter
 */
UserSchema.methods.resetLoginAttempts = function () {
  return this.updateOne({
    $set: { failedLoginAttempts: 0 },
    $unset: { lockUntil: 1 },
  });
};

/**
 * Adds a new refresh token to the user's session list
 * Automatically removes expired tokens and enforces max 5 devices
 */
UserSchema.methods.addRefreshToken = function (token, userAgent, ipAddress) {
  const maxTokens = 5;

  this.refreshTokens = this.refreshTokens.filter(
    (t) => t.expiresAt > new Date()
  );

  if (this.refreshTokens.length >= maxTokens) {
    this.refreshTokens = this.refreshTokens
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, maxTokens - 1);
  }

  this.refreshTokens.push({
    token,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    userAgent,
    ipAddress,
  });
};

/**
 * Removes a specific refresh token
 */
UserSchema.methods.removeRefreshToken = function (token) {
  this.refreshTokens = this.refreshTokens.filter((t) => t.token !== token);
};

/**
 * Checks if a refresh token exists and hasn't expired
 */
UserSchema.methods.hasValidRefreshToken = function (token) {
  return this.refreshTokens.some(
    (t) => t.token === token && t.expiresAt > new Date()
  );
};

/**
 * Invalidates all tokens by incrementing version
 */
UserSchema.methods.invalidateAllTokens = function () {
  this.tokenVersion += 1;
  this.refreshTokens = [];
};

/**
 * Generates a password reset code (6 digits)
 * Code expires in 15 minutes
 */
UserSchema.methods.createPasswordResetCode = function () {
  const resetCode = Math.floor(100000 + Math.random() * 900000).toString();

  this.resetPasswordToken = crypto
    .createHash("sha256")
    .update(resetCode)
    .digest("hex");

  this.resetPasswordExpires = Date.now() + 15 * 60 * 1000; // 15 minutes

  return resetCode;
};

/**
 * Generates an email verification token
 * Token expires in 24 hours
 */
UserSchema.methods.createEmailVerificationToken = function () {
  const verificationCode = Math.floor(
    100000 + Math.random() * 900000
  ).toString();

  this.emailVerificationToken = crypto
    .createHash("sha256")
    .update(verificationCode)
    .digest("hex");

  this.emailVerificationExpires = Date.now() + 15 * 60 * 1000; // 15 minutes

  return verificationCode;
};

/**
 * Finds a user by email verification code
 */
UserSchema.statics.findByVerificationCode = function (code) {
  const hashedCode = crypto.createHash("sha256").update(code).digest("hex");

  return this.findOne({
    emailVerificationToken: hashedCode,
    emailVerificationExpires: { $gt: Date.now() },
  });
};

/**
 * Marks email as verified
 */
UserSchema.methods.verifyEmail = function () {
  this.isEmailVerified = true;
  this.emailVerificationToken = undefined;
  this.emailVerificationExpires = undefined;
};

// ========== ADDRESS METHODS ==========

/**
 * Adds a new address
 * If it's the first address, automatically set as default
 */
UserSchema.methods.addAddress = function (addressData) {
  if (this.addresses.length === 0) {
    addressData.isDefault = true;
  }

  if (addressData.isDefault) {
    this.addresses.forEach((addr) => {
      addr.isDefault = false;
    });
  }

  this.addresses.push(addressData);
  return this;
};

/**
 * Updates an existing address
 */
UserSchema.methods.updateAddress = function (addressId, updateData) {
  const address = this.addresses.id(addressId);

  if (!address) {
    throw new Error("Address not found");
  }

  if (updateData.isDefault && !address.isDefault) {
    this.addresses.forEach((addr) => {
      addr.isDefault = false;
    });
  }

  Object.assign(address, updateData);
  return this;
};

/**
 * Removes an address
 */
UserSchema.methods.removeAddress = function (addressId) {
  const address = this.addresses.id(addressId);

  if (!address) {
    throw new Error("Address not found");
  }

  const wasDefault = address.isDefault;

  this.addresses.pull(addressId);

  if (wasDefault && this.addresses.length > 0) {
    this.addresses[0].isDefault = true;
  }

  return this;
};

/**
 * Sets an address as default
 */
UserSchema.methods.setDefaultAddress = function (addressId) {
  const address = this.addresses.id(addressId);

  if (!address) {
    throw new Error("Address not found");
  }

  this.addresses.forEach((addr) => {
    addr.isDefault = addr._id.toString() === addressId.toString();
  });

  return this;
};

// ========== WISHLIST METHODS ==========
// UPDATED: Simplified methods without variant handling

/**
 * Adds a product to wishlist (no variant needed)
 */
UserSchema.methods.addProductToWishlist = function (productId) {
  const existingItem = this.wishlist.find(
    (item) =>
      item.itemType === "product" &&
      item.product.toString() === productId.toString()
  );

  if (existingItem) {
    throw new Error("Product already in wishlist");
  }

  this.wishlist.push({
    itemType: "product",
    product: productId,
    addedAt: new Date(),
  });

  return this;
};

/**
 * Adds a pack to wishlist
 */
UserSchema.methods.addPackToWishlist = function (packId) {
  const existingItem = this.wishlist.find(
    (item) =>
      item.itemType === "pack" && item.pack.toString() === packId.toString()
  );

  if (existingItem) {
    throw new Error("Pack already in wishlist");
  }

  this.wishlist.push({
    itemType: "pack",
    pack: packId,
    addedAt: new Date(),
  });

  return this;
};

/**
 * Removes a product from wishlist
 */
UserSchema.methods.removeProductFromWishlist = function (productId) {
  this.wishlist = this.wishlist.filter(
    (item) =>
      !(
        item.itemType === "product" &&
        item.product.toString() === productId.toString()
      )
  );

  return this;
};

/**
 * Removes a pack from wishlist
 */
UserSchema.methods.removePackFromWishlist = function (packId) {
  this.wishlist = this.wishlist.filter(
    (item) =>
      !(item.itemType === "pack" && item.pack.toString() === packId.toString())
  );

  return this;
};

/**
 * Checks if a product is in wishlist
 */
UserSchema.methods.isProductInWishlist = function (productId) {
  return this.wishlist.some(
    (item) =>
      item.itemType === "product" &&
      item.product.toString() === productId.toString()
  );
};

/**
 * Checks if a pack is in wishlist
 */
UserSchema.methods.isPackInWishlist = function (packId) {
  return this.wishlist.some(
    (item) =>
      item.itemType === "pack" && item.pack.toString() === packId.toString()
  );
};

/**
 * Clears entire wishlist
 */
UserSchema.methods.clearWishlist = function () {
  this.wishlist = [];
  return this;
};

// ❌ DEPRECATED: Keep old methods for backward compatibility
UserSchema.methods.addToWishlist = function (productId, variantId) {
  console.warn(
    "addToWishlist is deprecated. Use addProductToWishlist instead."
  );
  // Ignore variantId, just add product
  return this.addProductToWishlist(productId);
};

UserSchema.methods.removeFromWishlist = function (productId, variantId) {
  console.warn(
    "removeFromWishlist is deprecated. Use removeProductFromWishlist instead."
  );
  // Ignore variantId, just remove product
  return this.removeProductFromWishlist(productId);
};

UserSchema.methods.isInWishlist = function (productId, variantId) {
  console.warn("isInWishlist is deprecated. Use isProductInWishlist instead.");
  // Ignore variantId, just check product
  return this.isProductInWishlist(productId);
};

// ========== STATIC METHODS ==========

/**
 * Finds a user by password reset code
 */
UserSchema.statics.findByResetCode = function (code) {
  const hashedCode = crypto.createHash("sha256").update(code).digest("hex");

  return this.findOne({
    resetPasswordToken: hashedCode,
    resetPasswordExpires: { $gt: Date.now() },
  });
};

/**
 * Finds a user by email verification token
 */
UserSchema.statics.findByVerificationToken = function (token) {
  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  return this.findOne({
    emailVerificationToken: hashedToken,
    emailVerificationExpires: { $gt: Date.now() },
  });
};

// ========== MIDDLEWARE ==========

// Clean up expired tokens before save
UserSchema.pre("save", function (next) {
  if (this.isModified("refreshTokens")) {
    this.refreshTokens = this.refreshTokens.filter(
      (token) => token.expiresAt > new Date()
    );
  }
  next();
});

// Update firstName, lastName, phone from first address if not set
UserSchema.pre("save", function (next) {
  if (
    this.addresses.length > 0 &&
    !this.firstName &&
    !this.lastName &&
    !this.phone
  ) {
    const firstAddress = this.addresses[0];
    this.firstName = firstAddress.firstName;
    this.lastName = firstAddress.lastName;
    this.phone = firstAddress.phone;
  }
  next();
});

module.exports = mongoose.model("User", UserSchema);
