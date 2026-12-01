import { test, expect } from '@playwright/test';
import { openModule, runId, letters } from './helpers/nav';

// Tenant module: list screen src/Pages/CustomerFile/UserList.jsx (/tenant/:hostelId?)
// with the Tenants / Walk-in / Check-out tabs, TenantListFilter, Customize Tabs,
// the Walk-in form (PayingGuestFile/AddCustomerPG.jsx) and the tenant details page
// (CustomerFile/TenantOverview.jsx). The Add Tenant wizard is covered in paying-guest.spec.js.
// Only the walk-in created here is deleted.

const rows = (page) => page.locator('[data-testid^="user-list-action-2-"]');

test.describe('Tenant list', () => {
  test.beforeEach(async ({ page }) => {
    await openModule(page, 'tenant');
    await expect(page.getByTestId('user-list-change-btn-1')).toBeVisible();
  });

  test('TC01 screen loads with tabs, search, add button and filters', async ({ page }) => {
    await expect(page.getByTestId('user-list-change-btn-1')).toHaveText('Tenants');
    await expect(page.getByTestId('user-list-change-btn-4')).toHaveText('Walk-in');
    await expect(page.getByTestId('user-list-change-btn-3')).toHaveText('Check-out');
    await expect(page.getByTestId('user-list-handlefilter-input')).toBeVisible();
    await expect(page.getByTestId('user-list-add-tenant-btn')).toBeVisible();
    await expect(page.getByTestId('user-list-show-dropdown-btn')).toBeVisible();
    await expect(page.getByTestId('user-list-statusselect-select').locator('input')).toBeAttached();
    await expect(page.getByTestId('user-list-month-change-select').locator('input')).toBeAttached();
    await expect(page.getByTestId('user-list-icon')).toBeVisible();
    await expect(page.getByTestId('user-list-open-icon')).toBeVisible();
    await expect(page.getByText('Total', { exact: true }).first()).toBeVisible();
    await expect(rows(page).first()).toBeVisible();
  });

  test('TC02 search with no match shows "No Search Results Found"', async ({ page }) => {
    await page.getByTestId('user-list-handlefilter-input').fill('zzqxnomatch');
    await expect(page.getByText('No Search Results Found', { exact: true })).toBeVisible();
    await expect(rows(page)).toHaveCount(0);
  });

  test('TC03 search by an existing tenant name narrows the list', async ({ page }) => {
    const first = rows(page).first();
    await expect(first).toBeVisible();
    // Full Name is the first text cell after the profile picture
    const name = (await first.locator('td').nth(1).innerText()).trim().split(/\s+/)[0];
    test.skip(!name || name === '-', 'First row has no name');

    await page.getByTestId('user-list-handlefilter-input').fill(name);
    await expect(rows(page).first()).toBeVisible();
    const texts = await rows(page).allInnerTexts();
    for (const t of texts) expect(t.toLowerCase()).toContain(name.toLowerCase());

    // Clearing the search brings the full list back
    await page.getByTestId('user-list-handlefilter-input').fill('');
    await expect(rows(page).first()).toBeVisible();
  });

  test('TC04 Add Tenant dropdown lists New Tenant, Shortstay and Booking', async ({ page }) => {
    await page.getByTestId('user-list-show-dropdown-btn').click();
    await expect(page.getByTestId('user-list-new-tenant-btn')).toHaveText('New Tenant');
    await expect(page.getByTestId('user-list-new-tenant-shortstay-btn')).toHaveText('New Tenant (Shortstay)');
    await expect(page.getByTestId('user-list-booking-btn')).toHaveText('Booking');

    // New Tenant opens the Add Tenant drawer
    await page.getByTestId('user-list-new-tenant-btn').click();
    await expect(page.getByText('Tenant Information', { exact: true })).toBeVisible();
    await page.getByTestId('add-tenant-request-close-icon').click();
    await expect(page.getByText('Tenant Information', { exact: true })).toHaveCount(0);
  });

  test('TC05 filter drawer opens with its fields and closes', async ({ page }) => {
    await page.getByTestId('user-list-icon').click();
    const drawer = page.getByTestId('tenant-list-filter-filter-system-filter-tenant-drawer');
    await expect(drawer).toBeVisible();
    await expect(page.getByTestId('tenant-list-filter-tenant-name-input')).toBeVisible();
    await expect(page.getByTestId('tenant-list-filter-tenant-status-select')).toBeAttached();
    await expect(page.getByTestId('tenant-list-filter-period-select')).toBeAttached();
    await expect(page.getByTestId('tenant-list-filter-sharing-type-select')).toBeAttached();
    await expect(page.getByTestId('tenant-list-filter-reset-btn')).toBeVisible();
    await expect(page.getByTestId('tenant-list-filter-apply-btn')).toBeVisible();

    await page.getByTestId('tenant-list-filter-close-icon').click();
    await expect(drawer).toHaveCount(0);
  });

  test('TC06 status filter offers "All" and the tenant statuses', async ({ page }) => {
    await page.getByTestId('user-list-statusselect-select').locator('input').click({ force: true });
    await expect(page.getByRole('option', { name: 'All', exact: true })).toBeVisible();
    expect(await page.getByRole('option').count()).toBeGreaterThan(1);
    await page.keyboard.press('Escape');
  });

  test('TC07 customize tabs panel: search columns and close', async ({ page }) => {
    await page.getByTestId('user-list-open-icon').click();
    await expect(page.getByText('Customize Tabs', { exact: true })).toBeVisible();
    await expect(page.getByTestId('user-list-reset-btn')).toBeVisible();
    await expect(page.getByTestId('user-list-save-btn')).toBeVisible();

    await page.getByTestId('user-list-search-text-input').fill('zzqxnocolumn');
    await expect(page.getByText('No results found', { exact: true })).toBeVisible();
    await page.getByTestId('user-list-search-text-input').fill('');
    await expect(page.getByText('No results found', { exact: true })).toHaveCount(0);

    // Clicking the backdrop closes the panel without saving
    await page.getByTestId('user-list-open-action').click({ position: { x: 10, y: 10 } });
    await expect(page.getByText('Customize Tabs', { exact: true })).toHaveCount(0);
  });

  test('TC08 check-out tab hides search and Add Tenant', async ({ page }) => {
    await page.getByTestId('user-list-change-btn-3').click();
    await expect(page.getByTestId('user-list-handlefilter-input')).toHaveCount(0);
    await expect(page.getByTestId('user-list-add-tenant-btn')).toHaveCount(0);
    await expect(page.getByTestId('user-list-change-btn-3')).toHaveClass(/border-\[#1E45E1\]/);
  });

  test('TC09 clicking a tenant opens the profile; back returns to the list', async ({ page }) => {
    await rows(page).first().click();
    await expect(page).toHaveURL(/tenant\/details\//);
    await expect(page.getByText('Tenant Profile', { exact: true })).toBeVisible();
    for (const tab of ['Overview', 'EB Reading', 'Bill', 'Transactions', 'Retainer']) {
      await expect(page.getByRole('tab', { name: tab, exact: true })).toBeVisible();
    }
    await expect(page.getByText('Basic Details', { exact: true })).toBeVisible();

    // Switching tabs
    await page.getByRole('tab', { name: 'Bill', exact: true }).click();
    await expect(page.getByRole('tab', { name: 'Bill', exact: true })).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('tab', { name: 'Overview', exact: true }).click();
    await expect(page.getByText('Basic Details', { exact: true })).toBeVisible();

    await page.locator('[data-testid^="tenant-overview-navigate-tenant-icon-"]').click();
    await expect(page).not.toHaveURL(/tenant\/details\//);
    await expect(page.getByTestId('user-list-change-btn-1')).toBeVisible();
  });
});

// ---------------------------------------------------------------------------

test.describe('Walk-in', () => {
  test.beforeEach(async ({ page }) => {
    await openModule(page, 'tenant');
    await page.getByTestId('user-list-change-btn-4').click();
    await expect(page.getByTestId('user-list-walk-in-btn')).toBeVisible();
  });

  test('TC10 walk-in tab shows the + Walk-In button and hides Add Tenant', async ({ page }) => {
    await expect(page.getByTestId('user-list-walk-in-btn')).toHaveText('+ Walk-In');
    await expect(page.getByTestId('user-list-add-tenant-btn')).toHaveCount(0);
    await expect(page.getByTestId('user-list-handlefilter-input')).toHaveCount(0);
  });

  test('TC11 walk-in form: empty save shows required errors, close dismisses', async ({ page }) => {
    await page.getByTestId('user-list-walk-in-btn').click();
    const first = page.getByTestId('pg-tenant-first-name');
    await expect(first).toBeVisible();
    await expect(page.getByText('Add New Tenant', { exact: true })).toBeVisible();

    await page.getByTestId('pg-tenant-save-info').click();
    await expect(page.getByText('Please Enter First Name', { exact: true })).toBeVisible();
    await expect(page.getByText('Please enter a valid mobile number', { exact: true })).toBeVisible();

    await page.getByTestId('pg-tenant-close').click();
    await expect(first).toHaveCount(0);
  });

  test('TC12 walk-in form: invalid mobile and email', async ({ page }) => {
    await page.getByTestId('user-list-walk-in-btn').click();
    await page.getByTestId('pg-tenant-first-name').fill('Walkin');

    const mobile = page.getByTestId('pg-tenant-mobile');
    await mobile.pressSequentially('12345');
    await expect(page.getByText('Please Enter Valid Mobile Number', { exact: true })).toBeVisible();

    await mobile.fill('0000000000');
    await page.getByTestId('pg-tenant-save-info').click();
    await expect(page.getByText('All digits cannot be zero', { exact: true })).toBeVisible();

    await mobile.fill('9876543210');
    await page.getByTestId('pg-tenant-email').fill('abc@site');
    await page.getByTestId('pg-tenant-save-info').click();
    await expect(page.getByText('Please Enter Valid Email ID', { exact: true })).toBeVisible();

    await page.getByTestId('pg-tenant-close').click();
  });

  test('TC13 create a walk-in, see it in the list, then delete it', async ({ page }) => {
    const last = `w${letters(runId % 1000000)}`;
    await page.getByTestId('user-list-walk-in-btn').click();
    await page.getByTestId('pg-tenant-first-name').fill('Walkin');
    await page.getByTestId('pg-tenant-last-name').fill(last);
    await page.getByTestId('pg-tenant-mobile').fill(`7${String(runId).slice(-9)}`);
    await page.getByTestId('pg-tenant-save-info').click();
    await expect(page.getByTestId('pg-tenant-first-name')).toHaveCount(0, { timeout: 30_000 });

    const row = page.locator('tr').filter({ hasText: new RegExp(`Walkin ${last}`, 'i') });
    await expect(row).toHaveCount(1);

    // Cleanup: delete the walk-in this test created
    await row.locator('[data-testid^="userlist-walkin-dots-click-action-"]').click();
    await page.locator('[data-testid^="userlist-walkin-delete-action-"]').click();
    await page.getByTestId('userlist-walkin-delete-customer-btn').click();
    await expect(row).toHaveCount(0);
  });
});
