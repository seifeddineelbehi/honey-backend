class WishlistResponseDTO {
  constructor(wishlist, message = 'Wishlist operation successful') {
    this.success = true;
    this.message = message;
    this.wishlist = wishlist.map(item => ({
      productId: item.product?._id || item.product,
      variantId: item.variantId,
      addedAt: item.addedAt,
      // Include populated product details if available
      ...(item.product?.title && {
        product: {
          id: item.product._id,
          title: item.product.title,
          slug: item.product.slug,
          subtitle: item.product.subtitle
        }
      })
    }));
    this.totalItems = wishlist.length;
  }
}

module.exports = WishlistResponseDTO;
