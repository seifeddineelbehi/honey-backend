// ========== ADMIN DTOs ==========

class AdminResponseDTO {
  constructor(admin) {
    this.success = true;
    this.data = {
      id: admin._id,
      email: admin.email,
      firstName: admin.firstName,
      lastName: admin.lastName,
      fullName: admin.fullName,
      role: admin.role,
      permissions: admin.permissions,
      isActive: admin.isActive,
      lastLogin: admin.lastLogin,
      createdAt: admin.createdAt,
      updatedAt: admin.updatedAt
    };
  }
}

class AdminAuthResponseDTO {
  constructor(admin, accessToken) {
    this.success = true;
    this.accessToken = `Bearer ${accessToken}`;
    this.admin = {
      id: admin._id,
      email: admin.email,
      firstName: admin.firstName,
      lastName: admin.lastName,
      fullName: admin.fullName,
      role: admin.role,
      permissions: admin.permissions,
      isActive: admin.isActive,
      lastLogin: admin.lastLogin
    };
  }
}

class AdminListItemDTO {
  constructor(admin) {
    this.id = admin._id;
    this.email = admin.email;
    this.firstName = admin.firstName;
    this.lastName = admin.lastName;
    this.fullName = admin.fullName;
    this.role = admin.role;
    this.isActive = admin.isActive;
    this.lastLogin = admin.lastLogin;
    this.createdAt = admin.createdAt;
  }
}

class AdminListResponseDTO {
  constructor(admins, total, page, limit) {
    this.success = true;
    this.data = admins.map(a => new AdminListItemDTO(a));
    this.pagination = {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    };
  }
}

class ActivityLogDTO {
  constructor(log) {
    this.action = log.action;
    this.details = log.details;
    this.ipAddress = log.ipAddress;
    this.userAgent = log.userAgent;
    this.timestamp = log.timestamp;
  }
}

class AdminActivityLogsResponseDTO {
  constructor(logs) {
    this.success = true;
    this.logs = logs.map(l => new ActivityLogDTO(l));
  }
}

class AdminProfileDTO {
  constructor(admin) {
    this.id = admin._id;
    this.email = admin.email;
    this.firstName = admin.firstName;
    this.lastName = admin.lastName;
    this.fullName = admin.fullName;
    this.role = admin.role;
    this.permissions = admin.permissions;
    this.isActive = admin.isActive;
    this.lastLogin = admin.lastLogin;
    this.createdAt = admin.createdAt;
    this.updatedAt = admin.updatedAt;
  }
}

class AdminProfileResponseDTO {
  constructor(admin) {
    this.success = true;
    this.data = new AdminProfileDTO(admin);
  }
}

// ========== DASHBOARD DTOs ==========

class DashboardStatsDTO {
  constructor(stats) {
    this.totalProducts = stats.totalProducts || 0;
    this.activeProducts = stats.activeProducts || 0;
    this.totalOrders = stats.totalOrders || 0;
    this.pendingOrders = stats.pendingOrders || 0;
    this.totalRevenue = stats.totalRevenue || 0;
    this.totalUsers = stats.totalUsers || 0;
    this.activeUsers = stats.activeUsers || 0;
    this.pendingReviews = stats.pendingReviews || 0;
    this.flaggedReviews = stats.flaggedReviews || 0;
    this.recentActivity = stats.recentActivity || [];
  }
}

class DashboardStatsResponseDTO {
  constructor(stats) {
    this.success = true;
    this.data = new DashboardStatsDTO(stats);
  }
}

// ========== MODERATION DTOs ==========

class PendingReviewDTO {
  constructor(review) {
    this.id = review._id;
    this.product = {
      id: review.product._id,
      title: review.product.title,
      slug: review.product.slug
    };
    this.user = {
      id: review.user._id,
      name: review.user.name || review.user.email,
      email: review.user.email
    };
    this.userName = review.userName;
    this.rating = review.rating;
    this.comment = review.comment;
    this.image = review.image;
    this.isVerifiedPurchase = review.isVerifiedPurchase;
    this.status = review.status;
    this.createdAt = review.createdAt;
  }
}

class FlaggedReviewDTO {
  constructor(review) {
    this.id = review._id;
    this.product = {
      id: review.product._id,
      title: review.product.title,
      slug: review.product.slug
    };
    this.user = {
      id: review.user._id,
      name: review.user.name || review.user.email,
      email: review.user.email
    };
    this.userName = review.userName;
    this.rating = review.rating;
    this.comment = review.comment;
    this.image = review.image;
    this.flagsCount = review.flags.count;
    this.flags = review.flags.reports.map(report => ({
      reportedBy: report.reportedByName,
      reason: report.reason,
      details: report.details,
      timestamp: report.timestamp
    }));
    this.moderationAction = review.moderationAction;
    this.status = review.status;
    this.createdAt = review.createdAt;
  }
}

class PendingReviewsResponseDTO {
  constructor(reviews, total, page, limit) {
    this.success = true;
    this.data = reviews.map(r => new PendingReviewDTO(r));
    this.pagination = {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    };
  }
}

class FlaggedReviewsResponseDTO {
  constructor(reviews, total, page, limit) {
    this.success = true;
    this.data = reviews.map(r => new FlaggedReviewDTO(r));
    this.pagination = {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    };
  }
}
class RegisterAdminRequestDTO {
  constructor(data) {
    this.email = data.email;
    this.password = data.password;
    this.firstName = data.firstName;
    this.lastName = data.lastName;
    this.registrationCode = data.registrationCode; // Secret code to prevent unauthorized registrations
  }
}

class RegisterAdminResponseDTO {
  constructor(admin) {
    this.success = true;
    this.message = 'Admin registration successful';
    this.admin = {
      id: admin._id,
      email: admin.email,
      firstName: admin.firstName,
      lastName: admin.lastName,
      fullName: admin.fullName,
      role: admin.role,
      permissions: admin.permissions,
      isActive: admin.isActive,
      createdAt: admin.createdAt
    };
  }
}

module.exports = {
  // Admin DTOs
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
  
  // Dashboard DTOs
  DashboardStatsDTO,
  DashboardStatsResponseDTO,
  
  // Moderation DTOs
  PendingReviewDTO,
  FlaggedReviewDTO,
  PendingReviewsResponseDTO,
  FlaggedReviewsResponseDTO


};
