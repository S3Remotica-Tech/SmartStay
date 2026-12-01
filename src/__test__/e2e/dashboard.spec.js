import { test, expect } from '@playwright/test';
import { openModule } from './helpers/nav';

// Home / Dashboard (src/Pages/Dashboard/Dashboard.jsx + Dash* child sections).
// Read-only screen: these tests only look and switch tabs, they never change data.

test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await openModule(page, 'home');
  });

  test('TC01 dashboard loads with its three top tabs', async ({ page }) => {
    await expect(page.getByTestId('dashboard-dashboard-btn')).toBeVisible();
    await expect(page.getByTestId('dashboard-announcement-btn')).toBeVisible();
    await expect(page.getByTestId('dashboard-updates-btn')).toBeVisible();
    // Dashboard tab is active by default (brand blue text)
    await expect(page.getByTestId('dashboard-dashboard-btn')).toHaveClass(/text-\[#1E45E1\]/);
  });

  test('TC02 summary cards render', async ({ page }) => {
    for (const title of ['Rooms & Beds', 'Occupancy', 'Tenants', 'Advance Holding']) {
      await expect(page.getByRole('heading', { name: title, exact: true }).first()).toBeVisible();
    }
    await expect(page.getByText('Total Rooms', { exact: true }).first()).toBeVisible();
  });

  test('TC03 all dashboard sections render', async ({ page }) => {
    for (const section of [
      'Quick Access & Follow-ups',
      'Expenses & Profit',
      'Core Analytics',
      'Tenant Requests & Complaints',
    ]) {
      await expect(page.getByRole('heading', { name: section, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('heading', { name: 'Occupancy Trend', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Revenue Trend', exact: true })).toBeVisible();
  });

  test('TC04 charts are drawn (recharts svg)', async ({ page }) => {
    await page.getByRole('heading', { name: 'Core Analytics', exact: true }).scrollIntoViewIfNeeded();
    await expect(page.locator('.recharts-wrapper').first()).toBeVisible();
    expect(await page.locator('.recharts-wrapper').count()).toBeGreaterThanOrEqual(2);
  });

  test('TC05 quick access tabs switch between check-ins and overdue invoices', async ({ page }) => {
    const checkin = page.getByTestId('dash-quick-access-active-tab-dashboard-btn-checkin');
    const overdue = page.getByTestId('dash-quick-access-active-tab-dashboard-btn-overdue');
    await expect(checkin).toContainText('Upcoming Check-ins');
    await expect(overdue).toContainText('Overdue Invoices');
    await expect(checkin).toHaveClass(/border-b-2/);

    await overdue.click();
    await expect(overdue).toHaveClass(/border-b-2/);
    await expect(checkin).not.toHaveClass(/border-b-2/);

    await checkin.click();
    await expect(checkin).toHaveClass(/border-b-2/);
  });

  test('TC06 date filter buttons of the sections are disabled', async ({ page }) => {
    // The filters exist in the UI but are intentionally disabled in the source for now
    await expect(page.getByTestId('dash-quick-access-open-btn')).toBeDisabled();
    await expect(page.getByTestId('dash-expense-profit-calendar-open-btn')).toBeDisabled();
    await expect(page.getByTestId('dash-core-analytics-open-btn')).toBeDisabled();
    await expect(page.getByTestId('dash-requests-and-complaints-show-request-filter-btn')).toBeDisabled();
  });

  test('TC07 Rooms & Beds info icon toggles the sharing breakdown', async ({ page }) => {
    const icon = page.getByTestId('dashboard-icon-1');
    await expect(icon).toBeVisible();
    const noSharing = await page.getByText('No sharing Details are there!').count();
    test.skip(noSharing > 0, 'Hostel has no sharing details, so the breakdown never opens');

    await icon.click();
    await expect(page.getByText('Detailed Sharing Breakdown')).toBeVisible();
    await icon.click();
    await expect(page.getByText('Detailed Sharing Breakdown')).toHaveCount(0);
  });

  test('TC08 Announcement tab shows Coming Soon', async ({ page }) => {
    await page.getByTestId('dashboard-announcement-btn').click();
    await expect(page.getByTestId('dashboard-announcement-btn')).toHaveClass(/text-\[#1E45E1\]/);
    await expect(page.getByRole('heading', { name: 'Coming Soon' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Quick Access & Follow-ups' })).toHaveCount(0);
  });

  test('TC09 Updates tab shows Coming Soon and Dashboard tab returns', async ({ page }) => {
    await page.getByTestId('dashboard-updates-btn').click();
    await expect(page.getByRole('heading', { name: 'Coming Soon' })).toBeVisible();

    await page.getByTestId('dashboard-dashboard-btn').click();
    await expect(page.getByRole('heading', { name: 'Coming Soon' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Core Analytics', exact: true })).toBeVisible();
  });
});
