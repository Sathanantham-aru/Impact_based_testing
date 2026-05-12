/**
 * Page Object Model: Product Page
 * URL: /product/:id
 * Covers: Product details, add to cart, wishlist, reviews, quantity selector
 */
class ProductPage {
  constructor(page) {
    this.page = page;

    // Product info
    this.productTitle       = page.locator('h1.product-title');
    this.productPrice       = page.locator('.product-price');
    this.productDescription = page.locator('.product-description');
    this.productImages      = page.locator('.product-image-carousel img');
    this.stockStatus        = page.locator('.stock-status');
    this.productRating      = page.locator('.product-rating-score');

    // Actions
    this.quantityInput      = page.locator('#product-quantity');
    this.increaseQtyBtn     = page.locator('#qty-increase');
    this.decreaseQtyBtn     = page.locator('#qty-decrease');
    this.addToCartButton    = page.locator('#add-to-cart-btn');
    this.wishlistButton     = page.locator('#add-to-wishlist-btn');
    this.buyNowButton       = page.locator('#buy-now-btn');

    // Cart feedback
    this.cartSuccessToast   = page.locator('.cart-toast-success');
    this.miniCartCount      = page.locator('.mini-cart-count');

    // Reviews
    this.reviewsSection     = page.locator('#reviews-section');
    this.reviewItems        = page.locator('.review-item');
    this.writeReviewButton  = page.locator('#write-review-btn');
  }

  async navigate(productId) {
    await this.page.goto(`/product/${productId}`);
  }

  async addToCart(quantity = 1) {
    await this.quantityInput.fill(String(quantity));
    await this.addToCartButton.click();
  }

  async addToWishlist() {
    await this.wishlistButton.click();
  }

  async getProductTitle() {
    return await this.productTitle.textContent();
  }

  async getProductPrice() {
    return await this.productPrice.textContent();
  }

  async isInStock() {
    const status = await this.stockStatus.textContent();
    return status.toLowerCase().includes('in stock');
  }
}

module.exports = { ProductPage };
