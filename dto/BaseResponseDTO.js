/**
 * Base Response DTOs
 * Provides consistent response structure across the API
 */

class SuccessResponseDTO {
  constructor(message, data = null, statusCode = 200) {
    this.success = true;
    this.message = message;
    this.data = data;
    this.statusCode = statusCode;
  }
}

class ErrorResponseDTO {
  constructor(message, statusCode = 500, errors = null) {
    this.success = false;
    this.message = message;
    this.statusCode = statusCode;
    if (errors) {
      this.errors = errors;
    }
  }
}

class PaginationDTO {
  constructor(page, limit, total) {
    this.page = parseInt(page);
    this.limit = parseInt(limit);
    this.total = total;
    this.pages = Math.ceil(total / parseInt(limit));
    this.hasNextPage = parseInt(page) < this.pages;
    this.hasPrevPage = parseInt(page) > 1;
  }
}

module.exports = {
  SuccessResponseDTO,
  ErrorResponseDTO,
  PaginationDTO
};
