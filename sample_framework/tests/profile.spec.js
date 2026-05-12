const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../pages/LoginPage');
const { UserProfilePage } = require('../pages/UserProfilePage');

/**
 * Test Suite: User Profile
 * Covers: view profile, edit profile, change password, saved addresses, order history
 */

test.describe('User Profile', () => {

  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();
    await loginPage.login('testuser@example.com', 'Password@123');
  });

  test('TC_PROFILE_001 - Profile page displays correct user info', async ({ page }) => {
    const profilePage = new UserProfilePage(page);
    await profilePage.navigate();
    const email = await profilePage.emailDisplay.textContent();
    expect(email).toContain('testuser@example.com');
  });

  test('TC_PROFILE_002 - Edit profile saves successfully', async ({ page }) => {
    const profilePage = new UserProfilePage(page);
    await profilePage.navigate();
    await profilePage.editProfile({ firstName: 'John', lastName: 'Doe', phone: '9876543210' });
    await expect(profilePage.profileSavedToast).toBeVisible();
  });

  test('TC_PROFILE_003 - Change password with valid credentials', async ({ page }) => {
    const profilePage = new UserProfilePage(page);
    await profilePage.navigate();
    await profilePage.changePassword({ currentPassword: 'Password@123', newPassword: 'NewPass@456' });
    await expect(profilePage.passwordChangedToast).toBeVisible();
  });

  test('TC_PROFILE_004 - Change password with wrong current password', async ({ page }) => {
    const profilePage = new UserProfilePage(page);
    await profilePage.navigate();
    await profilePage.changePassword({ currentPassword: 'WrongPass', newPassword: 'NewPass@456' });
    await expect(page.locator('.password-error-msg')).toBeVisible();
  });

  test('TC_PROFILE_005 - Order history shows past orders', async ({ page }) => {
    const profilePage = new UserProfilePage(page);
    await profilePage.navigate();
    await profilePage.ordersTab.click();
    const orderCount = await profilePage.getOrderHistory();
    expect(orderCount).toBeGreaterThanOrEqual(0);
  });

  test('TC_PROFILE_006 - Add new saved address', async ({ page }) => {
    const profilePage = new UserProfilePage(page);
    await profilePage.navigate();
    await profilePage.addressesTab.click();
    const beforeCount = await profilePage.savedAddressList.count();
    await profilePage.addNewAddressButton.click();
    // Fill address form
    await page.fill('#new-addr-line1', '999 New Street');
    await page.fill('#new-addr-city', 'San Francisco');
    await page.fill('#new-addr-zip', '94102');
    await page.click('#save-new-address-btn');
    const afterCount = await profilePage.savedAddressList.count();
    expect(afterCount).toBe(beforeCount + 1);
  });

});
