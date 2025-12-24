const mongoose = require('mongoose');
const crypto = require('crypto');

// Activity log schema
const activityLogSchema = new mongoose.Schema({
  action: {
    type: String,
    required: true,
    enum: [
      'login',
      'logout',
      'product_created',
      'product_updated',
      'product_deleted',
      'review_moderated',
      'review_responded',
      'user_updated',
      'user_suspended',
      'user_activated',
      'order_updated',
      'settings_changed',
      'account_created',
      'pack_created',
      'pack_updated'
    ]
  },
  details: { type: String, default: null },
  ipAddress: { type: String, default: null },
  userAgent: { type: String, default: null },
  timestamp: { type: Date, default: Date.now }
}, { _id: false });

// Refresh token schema
const refreshTokenSchema = new mongoose.Schema({
  token: { type: String, required: true },
  expiresAt: { type: Date, required: true },
  createdAt: { type: Date, default: Date.now },
  userAgent: { type: String, default: null },
  ipAddress: { type: String, default: null }
}, { _id: false });

const adminSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false
  },
  firstName: {
    type: String,
    required: [true, 'First name is required'],
    trim: true
  },
  lastName: {
    type: String,
    required: [true, 'Last name is required'],
    trim: true
  },
  role: {
    type: String,
    enum: {
      values: ['super_admin', 'admin', 'moderator'],
      message: '{VALUE} is not a valid role'
    },
    default: 'moderator'
  },
  permissions: {
    products: {
      create: { type: Boolean, default: false },
      read: { type: Boolean, default: true },
      update: { type: Boolean, default: false },
      delete: { type: Boolean, default: false }
    },
    reviews: {
      moderate: { type: Boolean, default: false },
      respond: { type: Boolean, default: false },
      delete: { type: Boolean, default: false }
    },
    users: {
      read: { type: Boolean, default: false },
      update: { type: Boolean, default: false },
      suspend: { type: Boolean, default: false }
    },
    orders: {
      read: { type: Boolean, default: false },
      update: { type: Boolean, default: false },
      cancel: { type: Boolean, default: false }
    },
    settings: {
      read: { type: Boolean, default: false },
      update: { type: Boolean, default: false }
    }
  },
  isActive: { type: Boolean, default: true },
  lastLogin: { type: Date, default: null },
  
  // Security
  failedLoginAttempts: { type: Number, default: 0 },
  lockUntil: { type: Date, default: null },
  tokenVersion: { type: Number, default: 0 },
  refreshTokens: {
    type: [refreshTokenSchema],
    default: [],
    select: false
  },
  
  // Password reset
  resetPasswordToken: { type: String, select: false },
  resetPasswordExpires: { type: Date, select: false },
  
  // Activity logs
  activityLogs: {
    type: [activityLogSchema],
    default: [],
    select: false
  },
  
  // Created by (super admin)
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    default: null
  }
}, {
  timestamps: true,
  toJSON: { 
    virtuals: true,
    transform: function(doc, ret) {
      delete ret.password;
      delete ret.refreshTokens;
      delete ret.resetPasswordToken;
      delete ret.resetPasswordExpires;
      delete ret.activityLogs;
      return ret;
    }
  },
  toObject: { virtuals: true }
});

// Virtual for full name
adminSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Virtual for checking if account is locked
adminSchema.virtual('isLocked').get(function() {
  return !!(this.lockUntil && this.lockUntil > Date.now());
});

// Indexes
adminSchema.index({ email: 1 });
adminSchema.index({ role: 1, isActive: 1 });
adminSchema.index({ createdAt: -1 });

// Pre-save middleware to set permissions based on role
adminSchema.pre('save', function(next) {
  if (this.isModified('role')) {
    switch (this.role) {
      case 'super_admin':
        this.permissions = {
          products: { create: true, read: true, update: true, delete: true },
          reviews: { moderate: true, respond: true, delete: true },
          users: { read: true, update: true, suspend: true },
          orders: { read: true, update: true, cancel: true },
          settings: { read: true, update: true }
        };
        break;
      case 'admin':
        this.permissions = {
          products: { create: true, read: true, update: true, delete: false },
          reviews: { moderate: true, respond: true, delete: false },
          users: { read: true, update: false, suspend: false },
          orders: { read: true, update: true, cancel: false },
          settings: { read: true, update: false }
        };
        break;
      case 'moderator':
        this.permissions = {
          products: { create: false, read: true, update: false, delete: false },
          reviews: { moderate: true, respond: true, delete: false },
          users: { read: true, update: false, suspend: false },
          orders: { read: true, update: false, cancel: false },
          settings: { read: false, update: false }
        };
        break;
    }
  }
  next();
});

// Instance methods for login attempts
adminSchema.methods.incLoginAttempts = function() {
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $set: { failedLoginAttempts: 1 },
      $unset: { lockUntil: 1 }
    });
  }
  
  const updates = { $inc: { failedLoginAttempts: 1 } };
  const needsLock = this.failedLoginAttempts + 1 >= 5;
  
  if (needsLock && !this.isLocked) {
    updates.$set = { lockUntil: Date.now() + 30 * 60 * 1000 }; // 30 minutes
  }
  
  return this.updateOne(updates);
};

adminSchema.methods.resetLoginAttempts = function() {
  return this.updateOne({
    $set: { failedLoginAttempts: 0 },
    $unset: { lockUntil: 1 }
  });
};

// Refresh token methods
adminSchema.methods.addRefreshToken = function(token, userAgent, ipAddress) {
  const maxTokens = 5;
  
  this.refreshTokens = this.refreshTokens.filter(
    t => t.expiresAt > new Date()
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
    ipAddress
  });
};

adminSchema.methods.removeRefreshToken = function(token) {
  this.refreshTokens = this.refreshTokens.filter(t => t.token !== token);
};

adminSchema.methods.hasValidRefreshToken = function(token) {
  return this.refreshTokens.some(
    t => t.token === token && t.expiresAt > new Date()
  );
};

adminSchema.methods.invalidateAllTokens = function() {
  this.tokenVersion += 1;
  this.refreshTokens = [];
};

// Password reset methods
adminSchema.methods.createPasswordResetCode = function() {
  const code = crypto.randomInt(100000, 999999).toString();
  this.resetPasswordToken = crypto
    .createHash('sha256')
    .update(code)
    .digest('hex');
  this.resetPasswordExpires = Date.now() + 15 * 60 * 1000; // 15 minutes
  return code;
};

adminSchema.statics.findByResetCode = function(code) {
  const hashedCode = crypto
    .createHash('sha256')
    .update(code)
    .digest('hex');
  
  return this.findOne({
    resetPasswordToken: hashedCode,
    resetPasswordExpires: { $gt: Date.now() }
  });
};

// Activity log methods
adminSchema.methods.logActivity = function(action, details = null, ipAddress = null, userAgent = null) {
  this.activityLogs.push({
    action,
    details,
    ipAddress,
    userAgent
  });
  
  // Keep only last 100 logs
  if (this.activityLogs.length > 100) {
    this.activityLogs = this.activityLogs.slice(-100);
  }
};

// Permission checking methods
adminSchema.methods.hasPermission = function(resource, action) {
  if (this.role === 'super_admin') return true;
  if (!this.isActive) return false;
  
  return this.permissions[resource] && this.permissions[resource][action];
};

adminSchema.methods.canAccessResource = function(resource) {
  if (this.role === 'super_admin') return true;
  if (!this.isActive) return false;
  
  const resourcePermissions = this.permissions[resource];
  if (!resourcePermissions) return false;
  
  return Object.values(resourcePermissions).some(perm => perm === true);
};

module.exports = mongoose.model('Admin', adminSchema);
