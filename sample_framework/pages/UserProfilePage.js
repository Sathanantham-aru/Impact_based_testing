/**
 * Page Object Model: User Profile Page
 * URL: /profile
 * Covers: View/edit profile, change password, saved addresses, order history
 */
class UserProfilePage {
  constructor(page) {
    this.page = page;

    // Profile info
    this.displayName        = page.locator('.profile-display-name');
    this.emailDisplay       = page.locator('.profile-email');
    this.avatarImage        = page.locator('.profile-avatar img');
    this.editProfileButton  = page.locator('#edit-profile-btn');

    // Edit form
    this.firstNameInput     = page.locator('#profile-first-name');
    this.lastNameInput      = page.locator('#profile-last-name');
    this.phoneInput         = page.locator('#profile-phone');
    this.saveProfileButton  = page.locator('#save-profile-btn');
    this.profileSavedToast  = page.locator('.profile-saved-toast');

    // Change password
    this.changePasswordTab   = page.locator('#tab-change-password');
    this.currentPasswordInput = page.locator('#current-password');
    this.newPasswordInput    = page.locator('#new-password');
    this.confirmPasswordInput = page.locator('#confirm-password');
    this.savePasswordButton  = page.locator('#save-password-btn');
    this.passwordChangedToast = page.locator('.password-changed-toast');

    // Saved addresses
    this.addressesTab        = page.locator('#tab-addresses');
    this.savedAddressList    = page.locator('.saved-address-item');
    this.addNewAddressButton = page.locator('#add-new-address-btn');
    this.deleteAddressButton = page.locator('.delete-address-btn');

    // Order history
    this.ordersTab           = page.locator('#tab-orders');
    this.orderHistoryItems   = page.locator('.order-history-item');
    this.orderStatusBadge    = page.locator('.order-status-badge');
  }

  async navigate() {
    await this.page.goto('/profile');
  }

  async editProfile({ firstName, lastName, phone }) {
    await this.editProfileButton.click();
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    await this.phoneInput.fill(phone);
    await this.saveProfileButton.click();
  }

  async changePassword({ currentPassword, newPassword }) {
    await this.changePasswordTab.click();
    await this.currentPasswordInput.fill(currentPassword);
    await this.newPasswordInput.fill(newPassword);
    await this.confirmPasswordInput.fill(newPassword);
    await this.savePasswordButton.click();
  }

  async getOrderHistory() {
    return await this.orderHistoryItems.count();
  }
}

module.exports = { UserProfilePage };
