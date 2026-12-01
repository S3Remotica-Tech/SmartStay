import { test, expect } from '@playwright/test';
import { openModule, uniqueName, uniqueMobile, runId, letters } from './helpers/nav';

// Paying Guest module (src/Pages/PayingGuestFile/):
//  - PgList.jsx / ParticularHostelDetails.jsx / BedDetailsMap.jsx — floors, rooms and beds grid
//  - AddFloor / AddRoom / AddBed modals, FilterModal, EmptyBed panel, AddCustomerPG (walk-in tenant)
//  - AddTenant.jsx wizard (opened from the Tenant list "Add Tenant" button)
// Only records created here are edited/deleted (a bed named b<run>, a draft tenant).

const bedName = `b${runId % 100000}`;

// Adds a bed to the first room and returns its tile.
async function addBed(page, name) {
  await page.getByTestId('pg-add-bed-tile').first().click();
  await expect(page.getByTestId('pg-bed-name-input')).toBeVisible();
  await page.getByTestId('pg-bed-name-input').fill(name);
  await page.getByTestId('pg-bed-amount-input').fill('9000');
  await page.getByTestId('pg-add-bed-submit').click();
  const bed = page.getByTestId(`pg-bed-${name}`);
  await expect(bed).toBeVisible();
  await expect(page.getByTestId('pg-bed-name-input')).toHaveCount(0);
  return bed;
}

// Deletes a bed this test created (empty bed panel → ⋮ → Delete → confirm).
async function deleteBed(page, name) {
  const bed = page.getByTestId(`pg-bed-${name}`);
  if (await page.getByTestId('pg-empty-bed-more').count() === 0) {
    await bed.getByTestId('pg-bed-icon').click();
  }
  await page.getByTestId('pg-empty-bed-more').click();
  await page.getByTestId('pg-empty-bed-delete').click();
  await page.getByTestId('delete-bed-delete-bed-btn').click();
  await expect(bed).toHaveCount(0);
}

test.describe('Paying Guest – floors, rooms and beds', () => {
  test.beforeEach(async ({ page }) => {
    await openModule(page, 'payingGuest');
    await expect(page.getByTestId('pg-add-floor-btn')).toBeVisible();
  });

  test('TC01 screen loads with floors, rooms and controls', async ({ page }) => {
    await expect(page.getByTestId('pg-add-floor-btn')).toHaveText(/\+ Floor/);
    await expect(page.locator('[data-testid^="pg-floor-"]').first()).toBeVisible();
    await expect(page.getByTestId('pg-floors-prev')).toBeVisible();
    await expect(page.getByTestId('pg-floors-next')).toBeVisible();
    await expect(page.getByTestId('pg-add-room-btn')).toBeVisible();
    await expect(page.getByTestId('pg-list-statusselect-select').locator('input')).toBeAttached();
    await expect(page.getByTestId('pg-list-month-select').locator('input')).toBeAttached();
    await expect(page.getByTestId('pg-list-icon')).toBeVisible();
    // Each room has an "Add bed" tile
    await expect(page.getByTestId('pg-add-bed-tile').first()).toBeVisible();
  });

  test('TC02 clicking a floor selects it', async ({ page }) => {
    const floors = page.locator('[data-testid^="pg-floor-"]');
    // The selected floor has the brand border
    await expect(floors.first()).toHaveClass(/border-\[#1E45E1\]/);
    test.skip((await floors.count()) < 2, 'Needs a hostel with two floors');
    await floors.nth(1).click();
    await expect(floors.nth(1)).toHaveClass(/border-\[#1E45E1\]/);
    await expect(floors.first()).not.toHaveClass(/border-\[#1E45E1\]/);
  });

  test('TC03 filter panel opens, toggles chips, clears and closes', async ({ page }) => {
    await page.getByTestId('pg-list-icon').click();
    await expect(page.getByRole('heading', { name: 'Filters' })).toBeVisible();
    for (const section of ['Bed Status', 'Room Type', 'Tenant Status', 'Payment Status']) {
      await expect(page.getByText(section, { exact: true })).toBeVisible();
    }
    const available = page.getByTestId('filter-modal-filter-change-btn-Available');
    await expect(available).not.toHaveClass(/bg-\[#F0F4FF\]/);
    await available.click();
    await expect(available).toHaveClass(/bg-\[#F0F4FF\]/);

    // Clear All goes back to "All"
    await page.getByTestId('filter-modal-clear-all-btn').click();
    await expect(available).not.toHaveClass(/bg-\[#F0F4FF\]/);
    await expect(page.getByTestId('filter-modal-apply-filters-btn')).toBeVisible();

    await page.getByTestId('filter-modal-close-btn').click();
    await expect(page.getByRole('heading', { name: 'Filters' })).toHaveCount(0);
  });

  test('TC04 add floor: empty submit shows error, close dismisses', async ({ page }) => {
    await page.getByTestId('pg-add-floor-btn').click();
    const input = page.getByTestId('add-floor-floor-name-or-no-input');
    await expect(input).toBeVisible();
    await expect(input).toBeFocused();
    await page.getByTestId('add-floor-create-floor-btn').click();
    await expect(page.getByText('Please Enter a Valid Floor Name or No', { exact: true })).toBeVisible();

    // Typing clears the error
    await input.fill('x');
    await expect(page.getByText('Please Enter a Valid Floor Name or No', { exact: true })).toHaveCount(0);

    await page.getByTestId('add-floor-close-icon').click();
    await expect(input).toHaveCount(0);
  });

  test('TC05 add room: empty submit shows error, close dismisses', async ({ page }) => {
    await page.getByTestId('pg-add-room-btn').first().click();
    const input = page.getByTestId('pg-room-name-input');
    await expect(input).toBeVisible();
    await page.getByTestId('pg-add-room-submit').click();
    await expect(page.getByText('Please Enter a Room No or Name', { exact: true })).toBeVisible();

    await page.getByTestId('pg-add-room-close').click();
    await expect(input).toHaveCount(0);
  });

  test('TC06 add bed: required errors and numeric-only amount', async ({ page }) => {
    await page.getByTestId('pg-add-bed-tile').first().click();
    const name = page.getByTestId('pg-bed-name-input');
    const amount = page.getByTestId('pg-bed-amount-input');
    await expect(name).toBeVisible();

    await page.getByTestId('pg-add-bed-submit').click();
    await expect(page.getByText('Please Enter a Valid Bed Number', { exact: true })).toBeVisible();
    await expect(page.getByText('Please Enter a Valid Amount', { exact: true })).toBeVisible();

    // Amount accepts digits only
    await amount.pressSequentially('12ab');
    await expect(amount).toHaveValue('12');
    await expect(page.getByText('Please Enter a Valid Amount', { exact: true })).toHaveCount(0);

    // Zero is not a valid amount
    await name.fill(bedName);
    await amount.fill('0');
    await page.getByTestId('pg-add-bed-submit').click();
    await expect(page.getByText('Please Enter a Valid Amount', { exact: true })).toBeVisible();

    await page.getByTestId('pg-add-bed-close').click();
    await expect(name).toHaveCount(0);
  });

  test('TC07 add a bed, see it in the grid, then delete it', async ({ page }) => {
    const bed = await addBed(page, bedName);
    await expect(bed).toContainText(bedName);

    // Clicking the new bed opens the empty-bed panel
    await bed.getByTestId('pg-bed-icon').click();
    await expect(page.getByText('Ready to book', { exact: true })).toBeVisible();
    await expect(page.getByTestId('pg-assign-tenant-btn')).toBeVisible();
    await expect(page.getByTestId('pg-add-tenant-btn')).toBeVisible();
    await expect(page.getByTestId('pg-empty-bed-tab-overview')).toBeVisible();
    await expect(page.getByTestId('pg-empty-bed-tab-activity')).toBeVisible();

    // Cleanup: delete the bed this test created
    await deleteBed(page, bedName);
  });

  test('TC08 add tenant from an empty bed: validation and close', async ({ page }) => {
    const name = `c${(runId + 1) % 100000}`;
    const bed = await addBed(page, name);
    await bed.getByTestId('pg-bed-icon').click();
    await page.getByTestId('pg-add-tenant-btn').click();

    const first = page.getByTestId('pg-tenant-first-name');
    const mobile = page.getByTestId('pg-tenant-mobile');
    await expect(first).toBeVisible();

    // Empty save → required errors
    await page.getByTestId('pg-tenant-save-info').click();
    await expect(page.getByText('Please Enter First Name', { exact: true })).toBeVisible();
    await expect(page.getByText('Please enter a valid mobile number', { exact: true })).toBeVisible();

    // First name rejects special characters
    await first.pressSequentially('ab@#c');
    await expect(first).toHaveValue('abc');
    await expect(page.getByText('Please Enter First Name', { exact: true })).toHaveCount(0);

    // Short mobile shows the live error, letters are stripped
    await mobile.fill('');
    await mobile.pressSequentially('98x7');
    await expect(mobile).toHaveValue('987');
    await expect(page.getByText('Please Enter Valid Mobile Number', { exact: true })).toBeVisible();

    // Mobile starting with 0 and a bad email are rejected on save
    await mobile.fill('0123456789');
    await page.getByTestId('pg-tenant-email').fill('bad@mail');
    await page.getByTestId('pg-tenant-save-info').click();
    await expect(page.getByText('Mobile number cannot start with 0', { exact: true })).toBeVisible();
    await expect(page.getByText('Please Enter Valid Email ID', { exact: true })).toBeVisible();

    await page.getByTestId('pg-tenant-close').click();
    await expect(first).toHaveCount(0);

    await deleteBed(page, name);
  });

  test('TC09 add tenant from an empty bed: Next goes to address step', async ({ page }) => {
    const name = `d${(runId + 2) % 100000}`;
    const bed = await addBed(page, name);
    await bed.getByTestId('pg-bed-icon').click();
    await page.getByTestId('pg-add-tenant-btn').click();

    await page.getByTestId('pg-tenant-first-name').fill('Pgtest');
    await page.getByTestId('pg-tenant-mobile').fill(uniqueMobile());
    await page.getByTestId('pg-tenant-next').click();
    await expect(page.getByTestId('pg-tenant-house-no')).toBeVisible();
    await expect(page.getByTestId('pg-tenant-pincode')).toBeVisible();

    // Invalid pincode is rejected on create
    await page.getByTestId('pg-tenant-pincode').fill('12345');
    await page.getByTestId('pg-tenant-create').click();
    await expect(page.getByText('Pin Code must be exactly 6 digits', { exact: true })).toBeVisible();

    // Previous returns to the basic details with values kept
    await page.getByTestId('pg-tenant-previous').click();
    await expect(page.getByTestId('pg-tenant-first-name')).toHaveValue('Pgtest');

    await page.getByTestId('pg-tenant-close').click();
    await deleteBed(page, name);
  });
});

// ---------------------------------------------------------------------------

test.describe('Add Tenant wizard', () => {
  const firstName = 'Wizard';
  const lastName = uniqueName('e').split(' ')[1];

  // Opens the drawer from Tenant → Add Tenant (or the Booking menu item).
  async function openWizard(page, booking = false) {
    if (booking) {
      await page.getByTestId('user-list-show-dropdown-btn').click();
      await page.getByTestId('user-list-booking-btn').click();
    } else {
      await page.getByTestId('user-list-add-tenant-btn').click();
    }
    await expect(page.getByText('Tenant Information', { exact: true })).toBeVisible();
  }

  async function fillStepOne(page, mobile = uniqueMobile()) {
    await page.getByTestId('add-tenant-first-name-input').fill(firstName);
    await page.getByTestId('add-tenant-last-name-input').fill(lastName);
    await page.getByTestId('add-tenant-mobile-number-input').fill(mobile);
  }

  test.beforeEach(async ({ page }) => {
    await openModule(page, 'tenant');
    await expect(page.getByTestId('user-list-add-tenant-btn')).toBeEnabled();
  });

  test('TC10 drawer opens on Step 1 with its fields and stepper', async ({ page }) => {
    await openWizard(page);
    await expect(page.getByTestId('add-tenant-change-input')).toBeVisible();
    await expect(page.getByTestId('add-tenant-first-name-input')).toBeVisible();
    await expect(page.getByTestId('add-tenant-last-name-input')).toBeVisible();
    await expect(page.getByTestId('add-tenant-mobile-number-input')).toBeVisible();
    await expect(page.getByTestId('add-tenant-email-id-input')).toBeVisible();
    await expect(page.getByTestId('add-tenant-id-proof-no-input')).toBeVisible();
    await expect(page.getByTestId('add-tenant-pincode-input')).toBeVisible();
    await expect(page.getByTestId('add-tenant-save-draft-btn')).toBeVisible();
    await expect(page.getByTestId('add-tenant-next-btn')).toBeVisible();

    // Check-in flow has 4 steps; Step 1 is current
    for (const id of [1, 2, 3, 4]) {
      await expect(page.getByTestId(`tenant-stepper-step-action-${id}`)).toBeVisible();
    }
    await expect(page.getByTestId('tenant-stepper-step-action-1')).toHaveAttribute('aria-current', 'step');
  });

  test('TC11 Step 1 empty Next shows required errors', async ({ page }) => {
    await openWizard(page);
    await page.getByTestId('add-tenant-next-btn').click();
    await expect(page.getByText('Please Enter First Name', { exact: true })).toBeVisible();
    await expect(page.getByText('Please enter a valid mobile number', { exact: true })).toBeVisible();
    await expect(page.getByTestId('tenant-stepper-step-action-1')).toHaveAttribute('aria-current', 'step');
  });

  test('TC12 Step 1 rejects invalid name, mobile, email and pincode', async ({ page }) => {
    await openWizard(page);
    const first = page.getByTestId('add-tenant-first-name-input');
    const mobile = page.getByTestId('add-tenant-mobile-number-input');

    await first.pressSequentially('Jo$hn!');
    await expect(first).toHaveValue('John');

    await mobile.pressSequentially('98a76');
    await expect(mobile).toHaveValue('9876');
    await expect(page.getByText('Please Enter Valid Mobile Number', { exact: true })).toBeVisible();

    await page.getByTestId('add-tenant-email-id-input').fill('wrong@mail');
    await expect(page.getByText('Please Enter  Valid Email Id', { exact: true })).toBeVisible();

    await page.getByTestId('add-tenant-pincode-input').fill('12345');
    await expect(page.getByText('Pin Code must be exactly 6 digits', { exact: true })).toBeVisible();

    await mobile.fill('0000000000');
    await page.getByTestId('add-tenant-email-id-input').fill('');
    await page.getByTestId('add-tenant-pincode-input').fill('');
    await page.getByTestId('add-tenant-next-btn').click();
    await expect(page.getByText('All digits cannot be zero', { exact: true })).toBeVisible();

    await mobile.fill('0987654321');
    await page.getByTestId('add-tenant-next-btn').click();
    await expect(page.getByText('Mobile number cannot start with 0', { exact: true })).toBeVisible();
    await expect(page.getByTestId('tenant-stepper-step-action-1')).toHaveAttribute('aria-current', 'step');
  });

  test('TC13 valid Step 1 → Step 2 check-in: empty Next shows required errors', async ({ page }) => {
    await openWizard(page);
    await fillStepOne(page);
    await page.getByTestId('add-tenant-next-btn').click();

    await expect(page.getByTestId('tenant-stepper-step-action-2')).toHaveAttribute('aria-current', 'step');
    await expect(page.getByTestId('add-tenant-booking-checkin-check-in-btn')).toBeVisible();
    await expect(page.getByTestId('add-tenant-booking-checkin-booking-btn')).toBeVisible();

    await page.getByTestId('add-tenant-booking-checkin-next-btn').click();
    // Joining date defaults to today, so no joining-date error
    await expect(page.getByText('Please Select Joining Date', { exact: true })).toHaveCount(0);
    await expect(page.getByText('Please Select Floor', { exact: true })).toBeVisible();
    await expect(page.getByText('Please Select Room', { exact: true })).toBeVisible();
    await expect(page.getByText('Please Select Bed', { exact: true })).toBeVisible();
    await expect(page.getByText('Please Enter Advance Amount', { exact: true })).toBeVisible();
    await expect(page.getByText('Please Enter Rental Amount', { exact: true })).toBeVisible();
    await expect(page.getByTestId('tenant-stepper-step-action-2')).toHaveAttribute('aria-current', 'step');
  });

  test('TC14 Step 2 amounts over the limit are flagged; refuse hides advance', async ({ page }) => {
    await openWizard(page);
    await fillStepOne(page);
    await page.getByTestId('add-tenant-next-btn').click();

    await page.getByTestId('add-tenant-booking-checkin-advance-amount-input').fill('400000');
    await page.getByTestId('add-tenant-booking-checkin-rental-amount-base-inr-input').fill('200000');
    await page.getByTestId('add-tenant-booking-checkin-next-btn').click();
    await expect(page.getByText('This amount seems higher than usual. Please double-check it (limit ₹3,00,000).', { exact: true })).toBeVisible();
    await expect(page.getByText('This amount seems higher than usual. Please double-check it (limit ₹1,00,000).', { exact: true })).toBeVisible();

    // Amount fields accept digits only
    const rent = page.getByTestId('add-tenant-booking-checkin-rental-amount-base-inr-input');
    await rent.fill('');
    await rent.pressSequentially('12ab');
    await expect(rent).toHaveValue('12');

    // "Refuse this amount" hides the advance field
    const refuse = page.getByTestId('add-tenant-booking-checkin-refuse-this-amount-btn');
    await expect(refuse).toHaveAttribute('aria-checked', 'false');
    await refuse.click();
    await expect(refuse).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('add-tenant-booking-checkin-advance-amount-input')).toHaveCount(0);
  });

  test('TC15 Step 2 booking tab: empty Next shows booking errors', async ({ page }) => {
    await openWizard(page);
    await fillStepOne(page);
    await page.getByTestId('add-tenant-next-btn').click();
    await page.getByTestId('add-tenant-booking-checkin-booking-btn').click();
    await expect(page.getByText('Booking Date', { exact: false }).first()).toBeVisible();

    await page.getByTestId('add-tenant-booking-checkin-next-btn').click();
    for (const msg of [
      'Please Select Booking Date',
      'Please Enter Booking Amount',
      'Please Select Joining Date',
      'Please Select Floor',
      'Please Select Room',
      'Please Select Bed',
      'Please Select Mode Of Transaction',
    ]) {
      await expect(page.getByText(msg, { exact: true })).toBeVisible();
    }
    // Booking skips Documents: the stepper drops step 3
    await expect(page.getByTestId('tenant-stepper-step-action-3')).toHaveCount(0);
  });

  test('TC16 stepper goes back to Step 1 with values kept', async ({ page }) => {
    await openWizard(page);
    const mobile = uniqueMobile();
    await fillStepOne(page, mobile);
    await page.getByTestId('add-tenant-next-btn').click();
    await expect(page.getByTestId('tenant-stepper-step-action-2')).toHaveAttribute('aria-current', 'step');

    // A completed step is clickable; a future step is not
    await expect(page.getByTestId('tenant-stepper-step-action-3')).not.toHaveAttribute('role', 'button');
    await page.getByTestId('tenant-stepper-step-action-1').click();
    await expect(page.getByTestId('tenant-stepper-step-action-1')).toHaveAttribute('aria-current', 'step');
    await expect(page.getByTestId('add-tenant-first-name-input')).toHaveValue(firstName);
    await expect(page.getByTestId('add-tenant-mobile-number-input')).toHaveValue(mobile);
  });

  test('TC17 closing with typed data asks to confirm (keep editing / discard)', async ({ page }) => {
    await openWizard(page);
    await page.getByTestId('add-tenant-first-name-input').fill(firstName);
    await page.getByTestId('add-tenant-request-close-icon').click();

    await expect(page.getByRole('alertdialog')).toBeVisible();
    await expect(page.getByText('Unsaved Changes', { exact: true })).toBeVisible();
    await expect(page.getByText('Tenant check-in details are not completed yet ?', { exact: true })).toBeVisible();

    await page.getByTestId('unsaved-changes-dialog-keep-editing-btn').click();
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    await expect(page.getByTestId('add-tenant-first-name-input')).toHaveValue(firstName);

    await page.getByTestId('add-tenant-request-close-icon').click();
    await page.getByTestId('unsaved-changes-dialog-discard-btn').click();
    await expect(page.getByText('Tenant Information', { exact: true })).toHaveCount(0);
  });

  test('TC18 closing an untouched drawer closes without asking', async ({ page }) => {
    await openWizard(page);
    await page.getByTestId('add-tenant-request-close-icon').click();
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    await expect(page.getByText('Tenant Information', { exact: true })).toHaveCount(0);
  });

  test('TC19 Booking menu opens the booking-only flow', async ({ page }) => {
    await openWizard(page, true);
    // Mobile search is disabled for booking-only
    await expect(page.getByTestId('add-tenant-change-input')).toBeDisabled();
    // Booking flow: steps 1, 2, 4 (no Documents)
    await expect(page.getByTestId('tenant-stepper-step-action-3')).toHaveCount(0);
    await expect(page.getByTestId('tenant-stepper-step-action-4')).toBeVisible();

    await fillStepOne(page);
    await page.getByTestId('add-tenant-next-btn').click();
    await expect(page.getByTestId('add-tenant-booking-checkin-booking-btn')).toBeVisible();
    await expect(page.getByTestId('add-tenant-booking-checkin-check-in-btn')).toHaveCount(0);
  });

  test('TC20 Save Draft creates a draft tenant in the list (then deleted)', async ({ page }) => {
    const draftLast = `d${letters(runId % 1000000)}`;
    await openWizard(page);
    await page.getByTestId('add-tenant-first-name-input').fill(firstName);
    await page.getByTestId('add-tenant-last-name-input').fill(draftLast);
    await page.getByTestId('add-tenant-mobile-number-input').fill(`8${String(runId).slice(-9)}`);
    await page.getByTestId('add-tenant-save-draft-btn').click();
    await expect(page.getByText('Tenant Information', { exact: true })).toHaveCount(0, { timeout: 30_000 });

    // The draft shows up in the tenant list
    await page.getByTestId('user-list-handlefilter-input').fill(draftLast);
    const row = page.locator('[data-testid^="user-list-action-2-"]').filter({ hasText: new RegExp(draftLast, 'i') });
    await expect(row).toHaveCount(1);
    await expect(row).toContainText('Draft');

    // Cleanup: delete the draft this test created
    await row.locator('[data-testid^="user-list-action-3-"]').click();
    await page.locator('[data-testid^="user-list-delete-btn-"]').click();
    await page.getByTestId('delete-draft-tenant-confirm-delete-btn').click();
    await expect(row).toHaveCount(0);
  });
});
