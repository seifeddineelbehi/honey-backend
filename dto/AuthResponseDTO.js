class AuthResponseDTO {
  constructor(user, accessToken, refreshToken = null) {
    this.success = true;
    this.user = {
      id: user._id,
      email: user.email,
      firstName: user.firstName || null,
      lastName: user.lastName || null,
      phone: user.phone || null,
      isEmailVerified: user.isEmailVerified,
      addressCount: user.addresses?.length || 0,
      wishlistCount: user.wishlist?.length || 0,
      createdAt: user.createdAt
    };
    this.accessToken = `Bearer ${accessToken}`;
    
    if (refreshToken) {
      this.refreshToken = refreshToken;
    }
    
    // Calculate token expiry (15 minutes from now)
    const expiryDate = new Date();
    expiryDate.setMinutes(expiryDate.getMinutes() + 15);
    this.accessTokenExpiry = expiryDate.toISOString();
  }
}

module.exports = AuthResponseDTO;
