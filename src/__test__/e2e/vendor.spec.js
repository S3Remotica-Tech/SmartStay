import { test, expect } from '@playwright/test';
import { openModule, uniqueName, uniqueMobile, letters, runId } from './helpers/nav';

// Vendor list (src/Pages/VendorFIle/VendorNew.jsx) and the Add/Edit Vendor page
// (AddVendorNew.jsx, route /add-vendor). Only the vendor created in TC12 is edited/deleted.

test.describe('Vendor list', () => {
  test.beforeEach(async ({ page }) => {
    await openModule(page, 'vendor');
  });

  test('TC01 screen loads with search, Add Vendor, stats and filters', async ({ page }) => {
    await expect(page.getByText('Vendor', { exact: true }).first()).toBeVisible();
    await expect(page.getByTestId('vendor-new-input-change-input')).toHaveAttribute('placeholder', 'Search...');
    await expect(page.getByTestId('vendor-new-add-vendor-btn')).toHaveText('Add Vendor');
    await expect(page.getByText('Total Vendors', { exact: true })).toBeVisible();
    await expect(page.getByText('Total Purchase', { exact: true })).toBeVisible();
    await expect(page.getByText('Total Paid', { exact: true })).toBeVisible();
    await expect(page.getByText('Outstanding (Payable)', { exact: true })).toBeVisible();
    await expect(page.getByTestId('vendor-new-statusselect-select').locator('input')).toBeAttached();
    await expect(page.getByTestId('vendor-new-statusselect-select-2').locator('input')).toBeAttached();
  });

  test('TC02 search with no match shows no vendor rows', async ({ page }) => {
    const search = page.getByTestId('vendor-new-input-change-input');
    await search.fill('zzqqxxnomatch');
    await expect(search).toHaveValue('zzqqxxnomatch');
    // Search is debounced 1.5s and sent to the server
    await expect(page.locator('[data-testid^="vendor-new-action-2-"]')).toHaveCount(0, { timeout: 15_000 });
  });

  test('TC03 category filter lists "All"', async ({ page }) => {
    await page.getByTestId('vendor-new-statusselect-select').locator('input').click({ force: true });
    await expect(page.getByRole('option', { name: 'All', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
  });

  test('TC04 Add Vendor opens the add page', async ({ page }) => {
    await page.getByTestId('vendor-new-add-vendor-btn').click();
    await expect(page).toHaveURL(/add-vendor/);
    await expect(page.getByRole('heading', { name: 'Add New Vendor' })).toBeVisible();
  });
});

test.describe('Add Vendor page', () => {
  test.beforeEach(async ({ page }) => {
    await openModule(page, 'vendor');
    await page.getByTestId('vendor-new-add-vendor-btn').click();
    await expect(page).toHaveURL(/add-vendor/);
  });

  test('TC05 form shows all fields', async ({ page }) => {
    await expect(page.getByText('Add a vendor you purchase goods or services from')).toBeVisible();
    await expect(page.getByTestId('add-vendor-new-vendor-name-input')).toHaveAttribute('placeholder', 'Enter vendor name');
    await expect(page.getByTestId('add-vendor-new-business-name-input')).toHaveAttribute('placeholder', 'Enter business name');
    await expect(page.getByTestId('add-vendor-new-vendor-category-select').locator('input')).toBeAttached();
    await expect(page.getByTestId('add-vendor-new-business-mobile-number-input')).toHaveAttribute('maxlength', '10');
    await expect(page.getByTestId('add-vendor-new-contact-person-name-input')).toBeVisible();
    await expect(page.getByTestId('add-vendor-new-contact-person-mobile-number-input')).toBeVisible();
    await expect(page.getByTestId('add-vendor-new-email-address-input')).toHaveAttribute('placeholder', 'name@company.com');
    await expect(page.getByTestId('add-vendor-new-description-textarea')).toBeVisible();
    await expect(page.getByTestId('add-vendor-new-address-no-area-street-sector-textarea')).toBeVisible();
    await expect(page.getByTestId('add-vendor-new-landmark-input')).toBeVisible();
    await expect(page.getByTestId('add-vendor-new-town-city-input')).toBeVisible();
    await expect(page.getByTestId('add-vendor-new-state-select').locator('input')).toBeAttached();
    await expect(page.getByTestId('add-vendor-new-pincode-input')).toHaveAttribute('maxlength', '6');
    await expect(page.getByTestId('add-vendor-new-gst-number-input')).toBeVisible();
    await expect(page.getByTestId('add-vendor-new-pan-number-input')).toBeVisible();
    await expect(page.getByTestId('add-vendor-new-vendor-allow-credit-checkbox')).not.toBeChecked();
    await expect(page.getByTestId('add-vendor-new-add-vendor-btn')).toHaveText('Save Vendor');
  });

  test('TC06 submit empty shows every required-field error', async ({ page }) => {
    await page.getByTestId('add-vendor-new-add-vendor-btn').click();
    for (const msg of [
      'Please Enter Vendor Name',
      'Please Enter  Business Name',
      'Please Select Vendor Category',
      'Please Enter Business Mobile Number',
      'Please Select Business Country Code',
      'Please Enter House No/Area/Street, Sector',
      'Please Enter City',
      'Please Enter Pincode',
      'Please Select State',
    ]) {
      await expect(page.getByText(msg, { exact: true })).toBeVisible();
    }
    await expect(page).toHaveURL(/add-vendor/);
  });

  test('TC07 vendor name and contact name accept letters only, mobile digits only', async ({ page }) => {
    await page.getByTestId('add-vendor-new-vendor-name-input').pressSequentially('Ravi1@ Kumar');
    await expect(page.getByTestId('add-vendor-new-vendor-name-input')).toHaveValue('Ravi Kumar');
    await page.getByTestId('add-vendor-new-contact-person-name-input').pressSequentially('Anu9#');
    await expect(page.getByTestId('add-vendor-new-contact-person-name-input')).toHaveValue('Anu');
    await page.getByTestId('add-vendor-new-business-mobile-number-input').pressSequentially('98ab765');
    await expect(page.getByTestId('add-vendor-new-business-mobile-number-input')).toHaveValue('98765');
  });

  test('TC08 invalid business mobile, contact mobile and email are rejected', async ({ page }) => {
    await page.getByTestId('add-vendor-new-business-mobile-number-input').fill('12345');
    // Contact mobile validates while typing
    await page.getByTestId('add-vendor-new-contact-person-mobile-number-input').fill('12345');
    await expect(page.getByText('Please Enter valid Mobile No', { exact: true })).toBeVisible();
    await page.getByTestId('add-vendor-new-contact-person-mobile-number-input').fill('0000000000');
    await expect(page.getByText('Mobile Number cannot contain all zeros', { exact: true })).toBeVisible();
    await page.getByTestId('add-vendor-new-email-address-input').fill('abc@gmail');
    await expect(page.getByText('Please Enter valid Email Id', { exact: true })).toBeVisible();
    await page.getByTestId('add-vendor-new-add-vendor-btn').click();
    await expect(page.getByText('Please enter  valid 10-digit mobile number', { exact: true })).toBeVisible();
    await expect(page.getByText('Please Enter  Valid Email Id', { exact: true })).toBeVisible();
  });

  test('TC09 pincode validation', async ({ page }) => {
    const pin = page.getByTestId('add-vendor-new-pincode-input');
    const save = page.getByTestId('add-vendor-new-add-vendor-btn');
    await pin.fill('6001');
    await expect(page.getByText('Pin Code Must Be Exactly 6 Digits', { exact: true })).toBeVisible();
    for (const [value, msg] of [
      ['000000', 'Pin Code cannot be all zeros'],
      ['060001', 'Pin Code cannot start with 0'],
      ['600000', 'Last 3 digits cannot be 000'],
    ]) {
      await pin.fill(value);
      await save.click();
      await expect(page.getByText(msg, { exact: true })).toBeVisible();
    }
  });

  test('TC10 GST and PAN format validation', async ({ page }) => {
    const gst = page.getByTestId('add-vendor-new-gst-number-input');
    const pan = page.getByTestId('add-vendor-new-pan-number-input');
    await gst.fill('22aaaaa');
    await expect(gst).toHaveValue('22AAAAA'); // upper-cased
    await expect(page.getByText('GST Number must be 15 characters.', { exact: true })).toBeVisible();
    await gst.fill('ABCDEFGHIJKLMNO');
    await expect(page.getByText('Enter a valid GST Number.', { exact: true })).toBeVisible();
    await pan.fill('ABCDE');
    await expect(page.getByText('PAN Number must be 10 characters.', { exact: true })).toBeVisible();
    await pan.fill('1234567890');
    await expect(page.getByText('Enter a valid PAN Number.', { exact: true })).toBeVisible();
    // Valid GST whose embedded PAN differs from the PAN field
    await gst.fill('22AAAAA0000A1Z5');
    await expect(page.getByText('Enter a valid GST Number.', { exact: true })).toHaveCount(0);
    await pan.fill('BBBBB1111B');
    await page.getByTestId('add-vendor-new-add-vendor-btn').click();
    await expect(page.getByText('GST PAN does not match the entered PAN Number.', { exact: true })).toBeVisible();
  });

  test('TC11 allow credit shows credit limit/period; Cancel returns to the list', async ({ page }) => {
    await expect(page.getByTestId('add-vendor-new-credit-limit-input')).toHaveCount(0);
    await page.getByText('Allow credit purchases', { exact: true }).click();
    await expect(page.getByTestId('add-vendor-new-vendor-allow-credit-checkbox')).toBeChecked();
    await page.getByTestId('add-vendor-new-credit-limit-input').pressSequentially('05000x');
    await expect(page.getByTestId('add-vendor-new-credit-limit-input')).toHaveValue('5000');
    await page.getByTestId('add-vendor-new-credit-period-input').pressSequentially('3a0');
    await expect(page.getByTestId('add-vendor-new-credit-period-input')).toHaveValue('30');

    await page.getByTestId('add-vendor-new-cancel-btn').click();
    await expect(page).toHaveURL(/\/vendor/);
    await expect(page.getByTestId('vendor-new-add-vendor-btn')).toBeVisible();
  });

  test('TC12 close button returns to the list', async ({ page }) => {
    await page.getByTestId('add-vendor-new-close-btn').click();
    await expect(page).toHaveURL(/\/vendor/);
    await expect(page.getByTestId('vendor-new-add-vendor-btn')).toBeVisible();
  });

  test('TC13 add a new vendor, find it by search, then delete it', async ({ page }) => {
    const name = uniqueName('Vendor');
    const business = `Biz ${letters(runId % 1000000)}`;
    const mobile = uniqueMobile().replace(/^9/, '8');

    await page.getByTestId('add-vendor-new-vendor-category-select').locator('input').click({ force: true });
    const category = page.getByRole('option').first();
    if (!(await category.isVisible({ timeout: 5_000 }).catch(() => false))) {
      test.skip(true, 'No vendor category in Settings on the test hostel');
    }
    await category.click();

    await page.getByTestId('add-vendor-new-vendor-name-input').fill(name);
    await page.getByTestId('add-vendor-new-business-name-input').fill(business);
    await page.getByTestId('add-vendor-new-business-country-code-select').locator('input').click({ force: true });
    await page.getByRole('option', { name: '+91' }).click();
    await page.getByTestId('add-vendor-new-business-mobile-number-input').fill(mobile);
    await page.getByTestId('add-vendor-new-address-no-area-street-sector-textarea').fill('12 Main Street');
    await page.getByTestId('add-vendor-new-town-city-input').fill('Chennai');
    await page.getByTestId('add-vendor-new-state-select').locator('input').fill('Tamil');
    await page.getByRole('option', { name: 'Tamil Nadu' }).click();
    await page.getByTestId('add-vendor-new-pincode-input').fill('600001');
    await page.getByTestId('add-vendor-new-add-vendor-btn').click();

    // Saving returns to the vendor list
    await expect(page.getByTestId('vendor-new-add-vendor-btn')).toBeVisible({ timeout: 20_000 });
    await page.getByTestId('vendor-new-input-change-input').fill(name);
    const row = page.locator('[data-testid^="vendor-new-action-2-"]').filter({ hasText: name });
    await expect(row).toHaveCount(1, { timeout: 20_000 });

    // Delete the vendor just created
    await row.locator('[data-testid^="vendor-new-action-3-"]').click();
    await page.locator('[data-testid^="vendor-new-delete-btn-"]').click();
    await expect(page.getByText('Are you sure you want to delete this vendor?')).toBeVisible();
    await page.getByTestId('vendor-new-confirm-delete-vendor-btn').click();
    await expect(row).toHaveCount(0, { timeout: 20_000 });
  });
});
