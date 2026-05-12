/**
 * Page Object Model: Shopping Cart Page
 * URL: /cart
 * Covers: View cart items, update quantity, remove items, proceed to checkout
 */
class CartPage {
  constructor(page) {
    this.page = page;

    // Cart items
    this.cartItemRows       = page.locator('.cart-item-row');
    this.cartItemName       = page.locator('.cart-item-name');
    this.cartItemPrice      = page.locator('.cart-item-price');
    this.cartItemQtyInput   = page.locator('.cart-item-qty');
    this.removeItemButton   = page.locator('.cart-remove-btn');
    this.emptyCartMessage   = page.locator('.empty-cart-msg');

    // Totals
    this.subTotalText       = page.locator('.cart-subtotal');
    this.taxText            = page.locator('.cart-tax');
    this.shippingText       = page.locator('.cart-shipping');
    this.grandTotalText     = page.locator('.cart-grand-total');

    // Actions
    this.proceedToCheckout  = page.locator('#proceed-to-checkout-btn');
    this.continueShopping   = page.locator('#continue-shopping-link');
    this.saveForLaterButton = page.locator('.save-for-later-btn');
    this.clearCartButton    = page.locator('#clear-cart-btn');

    // Promo
    this.promoCodeInput     = page.locator('#promo-code-input');
    this.applyPromoButton   = page.locator('#apply-promo-btn');
    this.promoSuccessMsg    = page.locator('.promo-success');
  }

  async navigate() {
    await this.page.goto('/cart');
  }

  async getCartItemCount() {
    return await this.cartItemRows.count();
  }

  async updateQuantity(itemIndex, quantity) {
    const qtyInput = this.cartItemQtyInput.nth(itemIndex);
    await qtyInput.fill(String(quantity));
    await qtyInput.press('Enter');
  }

  async removeItem(itemIndex) {
    await this.removeItemButton.nth(itemIndex).click();
  }

  async getGrandTotal() {
    return await this.grandTotalText.textContent();
  }

  async proceedToCheckoutPage() {
    await this.proceedToCheckout.click();
  }

  async applyPromo(code) {
    await this.promoCodeInput.fill(code);
    await this.applyPromoButton.click();
  }

  async isCartEmpty() {
    return await this.emptyCartMessage.isVisible();
  }
}

module.exports = { CartPage };
