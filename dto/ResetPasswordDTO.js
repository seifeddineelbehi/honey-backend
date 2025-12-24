class ResetPasswordDTO {
  constructor(data) {
    this.token = data.token;
    this.newPassword = data.newPassword;
  }

  validate() {
    const errors = [];

    if (!this.token) {
      errors.push('Reset token is required');
    }

    if (!this.newPassword || this.newPassword.length < 8) {
      errors.push('New password must be at least 8 characters');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

module.exports = ResetPasswordDTO;