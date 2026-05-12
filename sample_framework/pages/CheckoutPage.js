/**
 * Page Object Model: Checkout Page
 * URL: /checkout
 * Covers: Address form, payment method, order summary, coupon, place order
 */
class CheckoutPage {
  constructor(page) {
    this.page = page;

    // Address section
    this.fullNameInput      = page.locator('#checkout-full-name');
    this.addressLine1Input  = page.locator('#address-line1');
    this.cityInput          = page.locator('#city');
    this.zipInput           = page.locator('#zip-code');
    this.countryDropdown    = page.locator('#country-select');

    // Payment section
    this.cardNumberInput    = page.locator('#card-number');
    this.cardExpiryInput    = page.locator('#card-expiry');
    this.cardCVVInput       = page.locator('#card-cvv');
    this.cardHolderInput    = page.locator('#card-holder-name');
    this.paypalRadio        = page.locator('#payment-paypal');
    this.creditCardRadio    = page.locator('#payment-credit-card');

    // Coupon
    this.couponInput        = page.locator('#coupon-code');
    this.applyCouponButton  = page.locator('#apply-coupon-btn');
    this.couponSuccess      = page.locator('.coupon-success-msg');
    this.couponError        = page.locator('.coupon-error-msg');

    // Order summary
    this.orderSummaryTotal  = page.locator('.order-summary-total');
    this.orderItemsList     = page.locator('.order-items-list li');

    // Place order
    this.placeOrderButton   = page.locator('#place-order-btn');
    this.orderConfirmation  = page.locator('.order-confirmation-banner');
    this.orderIdText        = page.locator('.order-id');
  }

  async navigate() {
    await this.page.goto('/checkout');
  }

  async fillAddress({ fullName, address, city, zip, country }) {
    await this.fullNameInput.fill(fullName);
    await this.addressLine1Input.fill(address);
    await this.cityInput.fill(city);
    await this.zipInput.fill(zip);
    await this.countryDropdown.selectOption(country);
  }

  async fillCreditCard({ cardNumber, expiry, cvv, holderName }) {
    await this.creditCardRadio.check();
    await this.cardNumberInput.fill(cardNumber);
    await this.cardExpiryInput.fill(expiry);
    await this.cardCVVInput.fill(cvv);
    await this.cardHolderInput.fill(holderName);
  }

  async applyCoupon(code) {
    await this.couponInput.fill(code);
    await this.applyCouponButton.click();
  }

  async placeOrder() {
    await this.placeOrderButton.click();
  }

  async getOrderId() {
    return await this.orderIdText.textContent();
  }

  async isOrderConfirmed() {
    return await this.orderConfirmation.isVisible();
  }
}

module.exports = { CheckoutPage };
