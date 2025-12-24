class UserProfileDTO {
  constructor(user) {
    this.success = true;
    this.user = {
      id: user._id,
      email: user.email,
      firstName: user.firstName || null,
      lastName: user.lastName || null,
      phone: user.phone || null,
      isEmailVerified: user.isEmailVerified,
      isActive: user.isActive,
      addresses: user.addresses.map(addr => ({
        id: addr._id,
        firstName: addr.firstName,
        lastName: addr.lastName,
        phone: addr.phone,
        address: addr.address,
        governorate: addr.governorate,
        city: addr.city,
        postalCode: addr.postalCode,
        label: addr.label,
        isDefault: addr.isDefault,
        createdAt: addr.createdAt
      })),
      wishlist: user.wishlist.map(item => ({
        productId: item.product,
        variantId: item.variantId,
        addedAt: item.addedAt
      })),
      stats: {
        totalAddresses: user.addresses.length,
        totalWishlistItems: user.wishlist.length,
        totalOrders: user.orders?.length || 0,
        totalReviews: user.reviews?.length || 0
      },
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      lastLogin: user.lastLogin
    };
  }
}

module.exports = UserProfileDTO;
