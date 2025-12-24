class ReviewImageDTO {
  constructor(image) {
    this.url = image.url;
    this.alt = image.alt;
  }
}

class AdminResponseDTO {
  constructor(adminResponse) {
    this.text = adminResponse.text;
    this.date = adminResponse.date;
    this.respondedBy = adminResponse.respondedBy;
  }
}

class ReviewListItemDTO {
  constructor(review) {
    this.id = review._id;
    this.userName = review.userName;
    this.userId = review.user;
    this.rating = review.rating;
    this.comment = review.comment;
    this.image = review.image ? new ReviewImageDTO(review.image) : null;
    this.helpful = review.helpful;
    this.notHelpful = review.notHelpful;
    this.isVerifiedPurchase = review.isVerifiedPurchase;
    this.status = review.status;
    this.adminResponse = review.adminResponse
      ? new AdminResponseDTO(review.adminResponse)
      : null;
    this.createdAt = review.createdAt;
    this.updatedAt = review.updatedAt;
  }
}

class ReviewDetailDTO {
  constructor(review, userHelpfulStatus = null) {
    this.id = review._id;
    this.product = review.product;
    this.user = review.user;
    this.userName = review.userName;
    this.rating = review.rating;
    this.comment = review.comment;
    this.image = review.image ? new ReviewImageDTO(review.image) : null;
    this.helpful = review.helpful;
    this.notHelpful = review.notHelpful;
    this.isVerifiedPurchase = review.isVerifiedPurchase;
    this.status = review.status;
    this.adminResponse = review.adminResponse
      ? new AdminResponseDTO(review.adminResponse)
      : null;
    this.userHelpfulStatus = userHelpfulStatus; // 'helpful', 'not_helpful', or null
    this.createdAt = review.createdAt;
    this.updatedAt = review.updatedAt;
  }
}

class ReviewListResponseDTO {
  constructor(reviews, total, page, limit, stats = null) {
    this.success = true;
    this.data = reviews.map((r) => new ReviewListItemDTO(r));
    this.pagination = {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
    if (stats) {
      this.stats = stats;
    }
  }
}

class ReviewResponseDTO {
  constructor(review, userHelpfulStatus = null) {
    this.success = true;
    this.data = new ReviewDetailDTO(review, userHelpfulStatus);
  }
}

class ReviewStatsDTO {
  constructor(stats) {
    this.totalReviews = stats.totalReviews;
    this.averageRating = stats.averageRating;
    this.ratingDistribution = stats.ratingDistribution;
  }
}

module.exports = {
  ReviewListItemDTO,
  ReviewDetailDTO,
  ReviewListResponseDTO,
  ReviewResponseDTO,
  ReviewStatsDTO,
  ReviewImageDTO,
  AdminResponseDTO,
};
