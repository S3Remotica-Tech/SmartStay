import { test, expect } from '@playwright/test';
import { openModule, uniqueName, letters, runId } from './helpers/nav';

// Assets (src/Pages/AssetFile/Asset.jsx) and its Add/Edit drawer (AddAsset.jsx).
// Records created here use a unique name per run; only those are edited/deleted.

test.describe('Assets list', () => {
  test.beforeEach(async ({ page }) => {
    await openModule(page, 'assets');
  });

  test('TC01 screen loads with title, search and + Asset button', async ({ page }) => {
    await expect(page.getByText('Assets', { exact: true }).first()).toBeVisible();
    await expect(page.getByTestId('asset-handlefilter-input')).toBeVisible();
    await expect(page.getByTestId('asset-handlefilter-input')).toHaveAttribute('placeholder', 'Search');
    await expect(page.getByTestId('asset-asset-btn')).toBeVisible();
    await expect(page.getByTestId('asset-asset-btn')).toContainText('+ Asset');
    // Either the table (with its headers) or the empty-state message is shown
    const header = page.getByRole('columnheader', { name: 'Product Name' });
    const empty = page.getByText(/No Asset/i).first();
    await expect(header.or(empty)).toBeVisible();
  });

  test('TC02 search box accepts text', async ({ page }) => {
    // App bug: Asset.jsx sets disabled={canReadAssets}, so a user WITH read
    // permission gets a disabled search box (and filterInput never filters the list).
    test.fail();
    const search = page.getByTestId('asset-handlefilter-input');
    await expect(search).toBeEnabled({ timeout: 5_000 });
    await search.fill('laptop');
    await expect(search).toHaveValue('laptop');
  });
});

test.describe('Add Asset drawer', () => {
  test.beforeEach(async ({ page }) => {
    await openModule(page, 'assets');
    await page.getByTestId('asset-asset-btn').click();
    await expect(page.getByTestId('add-asset-action')).toBeVisible();
  });

  test('TC03 drawer opens with all fields', async ({ page }) => {
    await expect(page.getByText('Add Assets', { exact: true })).toBeVisible();
    await expect(page.getByTestId('add-asset-asset-name-input')).toHaveAttribute('placeholder', 'Enter Asset Name');
    await expect(page.getByTestId('add-asset-product-type-input')).toHaveAttribute('placeholder', 'Enter Product Type');
    await expect(page.getByTestId('add-asset-vendor-name-select').locator('input')).toBeAttached();
    await expect(page.getByTestId('add-asset-brand-name-input')).toHaveAttribute('placeholder', 'Enter Brand Name');
    await expect(page.getByTestId('add-asset-serial-number-input')).toHaveAttribute('placeholder', 'Enter Serial Number');
    await expect(page.getByTestId('add-asset-purchase-date')).toBeVisible();
    await expect(page.getByTestId('add-asset-price-input')).toHaveAttribute('placeholder', 'Enter Amount');
    await expect(page.getByTestId('add-asset-mode-of-payment-select').locator('input')).toBeAttached();
    await expect(page.getByTestId('add-asset-add-asset-btn')).toHaveText('Add Asset');
  });

  test('TC04 submit empty shows every required-field error', async ({ page }) => {
    await page.getByTestId('add-asset-add-asset-btn').click();
    await expect(page.getByText('Please Enter Asset Name', { exact: true })).toBeVisible();
    await expect(page.getByText('Please Enter Product Type', { exact: true })).toBeVisible();
    await expect(page.getByText('Please Select Mode Of Payment', { exact: true })).toBeVisible();
    await expect(page.getByText('Please Select Date', { exact: true })).toBeVisible();
    await expect(page.getByText('Please Enter Price', { exact: true })).toBeVisible();
    // Drawer stays open
    await expect(page.getByTestId('add-asset-action')).toBeVisible();
  });

  test('TC05 errors clear when the user types', async ({ page }) => {
    await page.getByTestId('add-asset-add-asset-btn').click();
    await expect(page.getByText('Please Enter Asset Name', { exact: true })).toBeVisible();
    await page.getByTestId('add-asset-asset-name-input').fill('Fan');
    await expect(page.getByText('Please Enter Asset Name', { exact: true })).toHaveCount(0);
    await page.getByTestId('add-asset-product-type-input').fill('Electrical');
    await expect(page.getByText('Please Enter Product Type', { exact: true })).toHaveCount(0);
    await page.getByTestId('add-asset-price-input').fill('100');
    await expect(page.getByText('Please Enter Price', { exact: true })).toHaveCount(0);
  });

  test('TC06 price accepts only numbers and zero price is rejected', async ({ page }) => {
    const price = page.getByTestId('add-asset-price-input');
    await price.pressSequentially('12ab-e');
    await expect(price).toHaveValue('12');
    await price.fill('');
    await price.pressSequentially('0');
    await page.getByTestId('add-asset-add-asset-btn').click();
    await expect(page.getByText('Please Enter Price', { exact: true })).toBeVisible();
  });

  test('TC07 brand name rejects digits and symbols', async ({ page }) => {
    const brand = page.getByTestId('add-asset-brand-name-input');
    await brand.pressSequentially('Sony123@');
    await expect(brand).toHaveValue('Sony');
  });

  test('TC08 purchase date cannot be in the future', async ({ page }) => {
    await page.getByTestId('add-asset-purchase-date').click();
    const dropdown = page.locator('.ant-picker-dropdown:visible');
    await expect(dropdown.locator('.ant-picker-cell-today')).toBeVisible();
    // Next month's cells are all disabled
    await dropdown.locator('.ant-picker-header-next-btn').click();
    await expect(dropdown.locator('.ant-picker-cell-in-view').first()).toHaveClass(/ant-picker-cell-disabled/);
  });

  test('TC09 close icon closes the drawer', async ({ page }) => {
    await page.getByTestId('add-asset-close-icon').click();
    await expect(page.getByTestId('add-asset-action')).toHaveCount(0);
  });

  test('TC10 add a new asset, edit it, then delete it', async ({ page }) => {
    const assetName = uniqueName('Asset');
    const product = `Prod ${letters(runId % 1000000)}`;
    const serial = `SN${runId}`;

    // Needs at least one bank/cash account for Mode Of Payment
    await page.getByTestId('add-asset-mode-of-payment-select').locator('input').click({ force: true });
    const option = page.getByRole('option').first();
    if (!(await option.isVisible({ timeout: 5_000 }).catch(() => false))) {
      test.skip(true, 'No bank/cash account on the test hostel for Mode Of Payment');
    }
    await option.click();

    await page.getByTestId('add-asset-asset-name-input').fill(assetName);
    await page.getByTestId('add-asset-product-type-input').fill(product);
    await page.getByTestId('add-asset-brand-name-input').fill('Testbrand');
    await page.getByTestId('add-asset-serial-number-input').fill(serial);
    await page.getByTestId('add-asset-purchase-date').click();
    await page.locator('.ant-picker-dropdown:visible .ant-picker-cell-today').click();
    await page.getByTestId('add-asset-price-input').fill('150');
    await page.getByTestId('add-asset-add-asset-btn').click();

    await expect(page.getByTestId('add-asset-action')).toHaveCount(0, { timeout: 20_000 });
    const row = page.locator('tr').filter({ hasText: serial });
    await expect(row).toBeVisible({ timeout: 20_000 });
    await expect(row).toContainText(assetName);
    await expect(row).toContainText(product);

    // Edit: opens prefilled; saving with no change shows "No Changes Detected"
    await row.locator('[data-testid^="asset-list-table-show-dots-action-"]').click();
    await page.locator('[data-testid^="asset-list-table-edit-action-"]').click();
    await expect(page.getByText('Edit an Asset', { exact: true })).toBeVisible();
    await expect(page.getByTestId('add-asset-asset-name-input')).toHaveValue(assetName);
    await page.getByTestId('add-asset-add-asset-btn').click();
    await expect(page.getByText('No Changes Detected', { exact: true })).toBeVisible();
    await page.getByTestId('add-asset-price-input').fill('175');
    await page.getByTestId('add-asset-add-asset-btn').click();
    await expect(page.getByTestId('add-asset-action')).toHaveCount(0, { timeout: 20_000 });
    await expect(row).toContainText('175');

    // Delete (only allowed while Unassigned)
    await row.locator('[data-testid^="asset-list-table-show-dots-action-"]').click();
    await page.locator('[data-testid^="asset-list-table-delete-action-"]').click();
    await expect(page.getByText('Are you sure you want to delete this asset?')).toBeVisible();
    await page.getByTestId('asset-list-table-delete-btn').click();
    await expect(row).toHaveCount(0, { timeout: 20_000 });
  });
});
