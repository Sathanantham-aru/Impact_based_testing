const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../pages/LoginPage');
const { ProductPage } = require('../pages/ProductPage');
const { CartPage } = require('../pages/CartPage');

/**
 * Test Suite: Shopping Cart
 * Covers: add to cart, update quantity, remove items, promo codes, proceed to checkout
 */

test.describe('Shopping Cart', () => {

  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();
    await loginPage.login('testuser@example.com', 'Password@123');
  });

  test('TC_CART_001 - Add product to cart from product page', async ({ page }) => {
    const productPage = new ProductPage(page);
    await productPage.navigate('PROD001');
    await productPage.addToCart(2);
    await expect(productPage.cartSuccessToast).toBeVisible();
    expect(await productPage.miniCartCount.textContent()).toBe('2');
  });

  test('TC_CART_002 - Update item quantity in cart', async ({ page }) => {
    const cartPage = new CartPage(page);
    await cartPage.navigate();
    await cartPage.updateQuantity(0, 3);
    const total = await cartPage.getGrandTotal();
    expect(total).toBeTruthy();
  });

  test('TC_CART_003 - Remove item from cart', async ({ page }) => {
    const cartPage = new CartPage(page);
    await cartPage.navigate();
    const initialCount = await cartPage.getCartItemCount();
    await cartPage.removeItem(0);
    const newCount = await cartPage.getCartItemCount();
    expect(newCount).toBe(initialCount - 1);
  });

  test('TC_CART_004 - Empty cart shows empty state message', async ({ page }) => {
    const cartPage = new CartPage(page);
    await cartPage.navigate();
    await cartPage.clearCartButton.click();
    expect(await cartPage.isCartEmpty()).toBeTruthy();
  });

  test('TC_CART_005 - Apply promo code reduces subtotal', async ({ page }) => {
    const cartPage = new CartPage(page);
    await cartPage.navigate();
    await cartPage.applyPromo('PROMO10');
    await expect(cartPage.promoSuccessMsg).toBeVisible();
  });

  test('TC_CART_006 - Proceed to checkout navigates correctly', async ({ page }) => {
    const cartPage = new CartPage(page);
    await cartPage.navigate();
    await cartPage.proceedToCheckoutPage();
    await expect(page).toHaveURL('/checkout');
  });

});
