const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../pages/LoginPage');

/**
 * Test Suite: Login Functionality
 * Covers: valid login, invalid credentials, empty fields, remember me, forgot password
 */

test.describe('Login Page', () => {

  test('TC_LOGIN_001 - Valid login with correct credentials', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();
    await loginPage.login('testuser@example.com', 'Password@123');
    expect(await loginPage.isLoggedIn()).toBeTruthy();
  });

  test('TC_LOGIN_002 - Invalid login with wrong password', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();
    await loginPage.login('testuser@example.com', 'WrongPassword');
    const error = await loginPage.getErrorMessage();
    expect(error).toContain('Invalid username or password');
  });

  test('TC_LOGIN_003 - Login with empty username', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();
    await loginPage.login('', 'Password@123');
    const error = await loginPage.getErrorMessage();
    expect(error).toContain('Username is required');
  });

  test('TC_LOGIN_004 - Login with empty password', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();
    await loginPage.login('testuser@example.com', '');
    const error = await loginPage.getErrorMessage();
    expect(error).toContain('Password is required');
  });

  test('TC_LOGIN_005 - Remember Me keeps session after browser restart', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();
    await loginPage.loginWithRememberMe('testuser@example.com', 'Password@123');
    expect(await loginPage.isLoggedIn()).toBeTruthy();
    // Verify cookie has extended expiry
    const cookies = await page.context().cookies();
    const sessionCookie = cookies.find(c => c.name === 'auth_token');
    expect(sessionCookie.expires).toBeGreaterThan(Date.now() / 1000 + 86400);
  });

  test('TC_LOGIN_006 - Forgot password link navigates correctly', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();
    await loginPage.forgotPasswordLink.click();
    await expect(page).toHaveURL('/forgot-password');
  });

  test('TC_LOGIN_007 - SQL injection attempt is rejected', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();
    await loginPage.login("' OR '1'='1", 'anything');
    const error = await loginPage.getErrorMessage();
    expect(error).toContain('Invalid username or password');
  });

});
