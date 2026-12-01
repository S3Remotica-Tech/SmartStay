import { test, expect } from '@playwright/test';
import { openModule } from './helpers/nav';

// Electricity (src/Pages/ElectrictyFile/EB_Hostel.jsx) — Room/Hostel Reading and
// Tenants Reading tabs, the per-room "Add Room Reading" drawer (AddRoomReading.jsx)
// and the room / tenant overview pages.
// No test saves a reading: the form is only validated and closed, so EB charges
// of real tenants are never changed.

test.describe('Electricity', () => {
  test.beforeEach(async ({ page }) => {
    await openModule(page, 'electricity');
    // Wait for the reading list (or its empty message) to arrive
    await expect(
      page.locator('table').or(page.getByText(/No Room reading found/i)).first(),
    ).toBeVisible();
  });

  // Room rows are only shown on a room-based hostel that has rooms.
  async function firstRoomRow(page) {
    const more = page.getByTestId('eb-hostel-more-options-btn-0');
    test.skip((await more.count()) === 0, 'No room rows (hostel-based EB or no rooms) on the test hostel');
    return more;
  }

  async function openAddReading(page) {
    const more = await firstRoomRow(page);
    await more.click();
    await page.getByTestId('eb-hostel-add-btn-0').click();
    await expect(page.getByText('Add Room Reading', { exact: true })).toBeVisible();
  }

  test('TC01 screen loads with title and both tabs', async ({ page }) => {
    await expect(page.getByText('Electricity', { exact: true }).first()).toBeVisible();
    const roomTab = page.getByTestId('eb-hostel-active-tab-room-action');
    await expect(roomTab).toHaveText(/^(Room Reading|Hostel Reading)$/);
    await expect(page.getByTestId('eb-hostel-tenants-reading-action')).toHaveText('Tenants Reading');
    // First tab is selected by default
    await expect(roomTab).toHaveClass(/border-blue-700/);
  });

  test('TC02 room reading table shows its columns', async ({ page }) => {
    await firstRoomRow(page);
    for (const col of ['Floor', 'Room', 'Occupants', 'Billing month', 'From', 'To', 'Total units', 'Amount', 'Action']) {
      await expect(page.getByRole('columnheader', { name: col, exact: true })).toBeVisible();
    }
  });

  test('TC03 Tenants Reading tab switches the table', async ({ page }) => {
    const tenantsTab = page.getByTestId('eb-hostel-tenants-reading-action');
    await tenantsTab.click();
    await expect(tenantsTab).toHaveClass(/border-blue-700/);
    await expect(page.getByTestId('eb-hostel-active-tab-room-action')).not.toHaveClass(/border-blue-700/);
    await expect(
      page.getByRole('columnheader', { name: 'Name', exact: true }).or(page.getByText(/No .* found/i)).first(),
    ).toBeVisible();

    await page.getByTestId('eb-hostel-active-tab-room-action').click();
    await expect(page.getByTestId('eb-hostel-active-tab-room-action')).toHaveClass(/border-blue-700/);
  });

  test('TC04 row menu shows the Add action', async ({ page }) => {
    const more = await firstRoomRow(page);
    await more.click();
    await expect(page.getByTestId('eb-hostel-add-btn-0')).toBeVisible();
    await expect(page.getByTestId('eb-hostel-add-btn-0')).toContainText('Add');
  });

  test('TC05 Add Room Reading drawer opens with its fields', async ({ page }) => {
    await openAddReading(page);
    await expect(page.getByPlaceholder('DD/MM/YYYY')).toBeVisible();
    await expect(page.getByTestId('add-room-reading-reading-input')).toBeVisible();
    await expect(page.getByTestId('add-room-reading-reading-input')).toHaveValue('');
    await expect(page.getByTestId('add-room-reading-cancel-btn')).toBeVisible();
    await expect(page.getByTestId('add-room-reading-submit-btn')).toHaveText('Add');
  });

  test('TC06 submit empty shows both required errors', async ({ page }) => {
    await openAddReading(page);
    await page.getByTestId('add-room-reading-submit-btn').click();
    await expect(page.getByText('Please select reading date', { exact: true })).toBeVisible();
    await expect(page.getByText('Please enter reading', { exact: true })).toBeVisible();
  });

  test('TC07 date only → reading error remains; typing clears it', async ({ page }) => {
    await openAddReading(page);
    await page.getByPlaceholder('DD/MM/YYYY').click();
    await page.locator('.ant-picker-dropdown:visible .ant-picker-cell-today').click();
    await page.getByTestId('add-room-reading-submit-btn').click();

    await expect(page.getByText('Please select reading date', { exact: true })).toHaveCount(0);
    const readingError = page.getByText('Please enter reading', { exact: true });
    await expect(readingError).toBeVisible();

    await page.getByTestId('add-room-reading-reading-input').fill('5');
    await expect(readingError).toHaveCount(0);
  });

  test('TC08 reading accepts numbers only', async ({ page }) => {
    await openAddReading(page);
    const reading = page.getByTestId('add-room-reading-reading-input');
    await expect(reading).toHaveAttribute('type', 'number');
    await reading.pressSequentially('12a.5');
    await expect(reading).toHaveValue('12.5');
  });

  test('TC09 future dates are disabled in the reading date picker', async ({ page }) => {
    await openAddReading(page);
    await page.getByPlaceholder('DD/MM/YYYY').click();
    const dropdown = page.locator('.ant-picker-dropdown:visible');
    await expect(dropdown.locator('.ant-picker-cell-today')).not.toHaveClass(/ant-picker-cell-disabled/);
    // Next month's days are all in the future
    await dropdown.locator('.ant-picker-header-next-btn').click();
    await expect(
      dropdown.locator('.ant-picker-cell-in-view').first(),
    ).toHaveClass(/ant-picker-cell-disabled/);
  });

  test('TC10 Cancel and close icon close the drawer', async ({ page }) => {
    await openAddReading(page);
    await page.getByTestId('add-room-reading-cancel-btn').click();
    await expect(page.getByText('Add Room Reading', { exact: true })).toHaveCount(0);

    await openAddReading(page);
    await page.getByTestId('add-room-reading-close-icon').click();
    await expect(page.getByText('Add Room Reading', { exact: true })).toHaveCount(0);
  });

  test('TC11 room name opens the room overview and back returns', async ({ page }) => {
    await firstRoomRow(page);
    await page.getByTestId('eb-hostel-action-0').click();
    await expect(page.getByTestId('eb-room-overview-leftarrow-img')).toBeVisible();
    await expect(page.getByTestId('eb-room-overview-reading-action')).toBeVisible();
    await expect(page.getByTestId('eb-room-overview-occupants-action')).toBeVisible();

    await page.getByTestId('eb-room-overview-leftarrow-img').click();
    await expect(page.getByTestId('eb-hostel-active-tab-room-action')).toBeVisible();
  });

  test('TC12 tenant name opens the tenant overview and back returns', async ({ page }) => {
    await page.getByTestId('eb-hostel-tenants-reading-action').click();
    const tenant = page.getByTestId('eb-hostel-tenants-details-page-action-0');
    await page.waitForTimeout(1000);
    test.skip((await tenant.count()) === 0, 'No tenant readings on the test hostel');
    await tenant.click();
    await expect(page.getByTestId('eb-tenant-overview-leftarrow-img')).toBeVisible();
    await expect(page.getByTestId('eb-tenant-overview-current-reading-action')).toBeVisible();

    await page.getByTestId('eb-tenant-overview-leftarrow-img').click();
    await expect(page.getByTestId('eb-hostel-tenants-reading-action')).toBeVisible();
  });
});
