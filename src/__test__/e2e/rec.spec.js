import { test, expect } from '@playwright/test';
import { openApp } from './helpers/auth';

test.use({
  viewport: {
    height: 580,
    width: 1260
  }
});

// Unique data per run: the app rejects a duplicate bed name in a room and a
// duplicate tenant mobile, so fixed values only work on the first run.
const runId = Date.now();
const letters = (n) => n.toString(26).replace(/\d/g, (d) => 'qrstuvwxyz'[d]); // digits → letters (names reject digits)
const bedName = `b${runId % 100000}`;
const lastName = `p${letters(runId % 100000)}`;
const mobile = `9${String(runId).slice(-9)}`;

test('recording-20261128-1127', async ({ page }) => {
  await openApp(page); // logged in, on E2E_HOSTEL
  // Go to Manage → Paying Guest (a direct URL redirects to the dashboard).
  await page.getByTestId('sidebar-manage-btn').click();
  await page.getByTestId('sidebar-paying-guest-link').click();

  // Add a bed to the first room (there is one "Add bed" tile per room).
  await page.getByTestId('pg-add-bed-tile').first().click();
  await page.getByTestId('pg-bed-name-input').fill(bedName);
  await page.getByTestId('pg-bed-amount-input').fill('9000');
  await page.getByTestId('pg-add-bed-submit').click();
  const bed = page.getByTestId(`pg-bed-${bedName}`);
  await expect(bed).toBeVisible();

  // Create a tenant from the bed.
  await bed.getByTestId('pg-bed-icon').click();
  await page.getByTestId('pg-add-tenant-btn').click();
  await page.getByTestId('pg-tenant-first-name').fill('mathu');
  await page.getByTestId('pg-tenant-last-name').fill(lastName);
  await page.getByTestId('pg-tenant-mobile').fill(mobile);
  await page.getByTestId('pg-tenant-save-info').click();

  // Check the tenant in to the same bed.
  await bed.getByTestId('pg-bed-icon').click();
  await page.getByTestId('pg-assign-tenant-btn').click();
  await page.getByTestId('pg-checkin-tenant-select').locator('input').click();
  await page.getByRole('option', { name: new RegExp(`mathu ${lastName}`, 'i') }).click();
  await page.getByTestId('pg-checkin-stay-type-select').locator('input').click();
  await page.getByRole('option', { name: 'Long Stay' }).click();
  await page.getByTestId('pgassign-tenant-joining-date').click();
  await page.locator('.ant-picker-dropdown:visible .ant-picker-cell-today').click();
  await page.getByTestId('pg-checkin-refuse-advance-toggle').click();
  await page.getByTestId('pg-checkin-rent-amount').fill('9000');
  await page.getByTestId('pg-checkin-submit').click();
});
