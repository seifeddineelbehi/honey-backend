class ErrorResponseDTO {
  constructor(message, statusCode = 400, details = null) {
    this.success = false;
    this.error = message;
    this.statusCode = statusCode;
    if (details) {
      this.details = details;
    }
  }
}

module.exports = ErrorResponseDTO;