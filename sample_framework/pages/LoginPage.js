/**
 * Page Object Model: Login Page
 * URL: /login
 * Covers: Username/Password login, Remember Me, Forgot Password link
 */
class LoginPage {
  constructor(page) {
    this.page = page;

    // Locators
    this.usernameInput     = page.locator('#username');
    this.passwordInput     = page.locator('#password');
    this.loginButton       = page.locator('#login-btn');
    this.rememberMeCheckbox = page.locator('#remember-me');
    this.forgotPasswordLink = page.locator('a.forgot-password');
    this.errorMessage      = page.locator('.login-error-msg');
    this.welcomeBanner     = page.locator('.welcome-banner');
  }

  async navigate() {
    await this.page.goto('/login');
  }

  async login(username, password) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  async loginWithRememberMe(username, password) {
    await this.rememberMeCheckbox.check();
    await this.login(username, password);
  }

  async getErrorMessage() {
    return await this.errorMessage.textContent();
  }

  async isLoggedIn() {
    return await this.welcomeBanner.isVisible();
  }
}

module.exports = { LoginPage };
