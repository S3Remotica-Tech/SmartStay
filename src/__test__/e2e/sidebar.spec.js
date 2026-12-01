import { test, expect } from '@playwright/test';
import { openApp } from './helpers/auth';
import { MODULES, gotoModule } from './helpers/nav';

// Sidebar navigation (src/Components/Sidebar.jsx): every module link opens its screen.
test.describe('Sidebar navigation', () => {
  test.beforeEach(async ({ page }) => {
    await openApp(page);
  });

  for (const [i, name] of Object.keys(MODULES).entries()) {
    test(`TC${String(i + 1).padStart(2, '0')} opens ${name}`, async ({ page }) => {
      await gotoModule(page, name); // asserts the module URL
      // Still there after the screen loads (no redirect back to the dashboard).
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(MODULES[name].url);
    });
  }
});
