const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../pages/LoginPage');
const { CartPage } = require('../pages/CartPage');
const { CheckoutPage } = require('../pages/CheckoutPage');

/**
 * Test Suite: Checkout Flow
 * Covers: full checkout, coupon apply, payment methods, address validation, order confirmation
 */

test.describe('Checkout Flow', () => {

  test.beforeEach(async ({ page }) => {
    // Login before each checkout test
    const loginPage = new LoginPage(page);
    await loginPage.navigate();
    await loginPage.login('testuser@example.com', 'Password@123');
  });

  test('TC_CHECKOUT_001 - Complete checkout with credit card', async ({ page }) => {
    const checkoutPage = new CheckoutPage(page);
    await checkoutPage.navigate();
    await checkoutPage.fillAddress({
      fullName: 'John Doe', address: '123 Main St',
      city: 'New York', zip: '10001', country: 'US'
    });
    await checkoutPage.fillCreditCard({
      cardNumber: '4111111111111111', expiry: '12/26',
      cvv: '123', holderName: 'John Doe'
    });
    await checkoutPage.placeOrder();
    expect(await checkoutPage.isOrderConfirmed()).toBeTruthy();
  });

  test('TC_CHECKOUT_002 - Apply valid coupon reduces total', async ({ page }) => {
    const checkoutPage = new CheckoutPage(page);
    await checkoutPage.navigate();
    const totalBefore = await checkoutPage.orderSummaryTotal.textContent();
    await checkoutPage.applyCoupon('SAVE20');
    const totalAfter = await checkoutPage.orderSummaryTotal.textContent();
    expect(parseFloat(totalAfter.replace('$', ''))).toBeLessThan(parseFloat(totalBefore.replace('$', '')));
  });

  test('TC_CHECKOUT_003 - Invalid coupon shows error', async ({ page }) => {
    const checkoutPage = new CheckoutPage(page);
    await checkoutPage.navigate();
    await checkoutPage.applyCoupon('INVALIDCODE');
    await expect(checkoutPage.couponError).toBeVisible();
  });

  test('TC_CHECKOUT_004 - Checkout with PayPal payment method', async ({ page }) => {
    const checkoutPage = new CheckoutPage(page);
    await checkoutPage.navigate();
    await checkoutPage.fillAddress({
      fullName: 'Jane Smith', address: '456 Oak Ave',
      city: 'Boston', zip: '02101', country: 'US'
    });
    await checkoutPage.paypalRadio.check();
    await checkoutPage.placeOrder();
    // Should redirect to PayPal
    await expect(page).toHaveURL(/paypal\.com/);
  });

  test('TC_CHECKOUT_005 - Missing address fields shows validation errors', async ({ page }) => {
    const checkoutPage = new CheckoutPage(page);
    await checkoutPage.navigate();
    await checkoutPage.placeOrder(); // without filling address
    await expect(page.locator('.validation-error')).toBeVisible();
  });

  test('TC_CHECKOUT_006 - Order ID is generated and displayed', async ({ page }) => {
    const checkoutPage = new CheckoutPage(page);
    await checkoutPage.navigate();
    await checkoutPage.fillAddress({
      fullName: 'Test User', address: '789 Pine Rd',
      city: 'Chicago', zip: '60601', country: 'US'
    });
    await checkoutPage.fillCreditCard({
      cardNumber: '4111111111111111', expiry: '12/26',
      cvv: '456', holderName: 'Test User'
    });
    await checkoutPage.placeOrder();
    const orderId = await checkoutPage.getOrderId();
    expect(orderId).toMatch(/ORD-\d{8}/);
  });

});
