import { test } from '@playwright/test';
import { openModule } from './helpers/nav';

test('explore', async ({ page }) => {
  test.setTimeout(300000);
  await openModule(page, 'settings');
  const menus = { 'general': [], organization: ['manage-pg', 'security', 'subscription', 'integration'], 'pg-configuration': ['electricity', 'billing-rule', 'notifications', 'invoice', 'agreement'], 'lists-categories': ['expenses', 'vendor-category', 'complaints', 'amenities'], 'user-management': ['user', 'role'], 'tenant-app-controls': [] };
  for (const [m, subs] of Object.entries(menus)) {
    await page.getByTestId(`setting-all-pages-active-menu-btn-${m}`).click();
    await page.waitForTimeout(2500);
    console.log(`#### ${m} ${page.url()}\n` + (await page.locator('main').innerText()).slice(0, 400));
    for (const s of subs) {
      await page.getByTestId(`setting-all-pages-settings-navigate-btn-${s}`).click();
      await page.waitForTimeout(2500);
      console.log(`#### ${s} ${page.url()}\n` + (await page.locator('main').innerText()).slice(0, 400));
    }
  }
});
