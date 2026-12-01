import { test, expect } from '@playwright/test';
import { openModule, letters, runId } from './helpers/nav';

// Banking (src/Pages/Banking/BankingNew.jsx) and the Add New Account drawer
// (AddNewAccount.jsx). Only the account created in TC11 is deleted.
// Note: the radio ids are off by one in the source and are kept as-is (renaming breaks tests):
//   add-new-account-type-radio = Bank Account, -bank-account-radio = Cash Account,
//   -cash-account-radio = Credit Card.

// Opens the "Add Bank / Cash / Credit Card Account" drawer (tile id differs when no account exists).
async function openAddAccount(page) {
  const tile = page
    .getByTestId('banking-new-add-bank-cash-credit-action-2')
    .or(page.getByTestId('banking-new-add-bank-cash-credit-action'));
  await tile.first().click();
  await expect(page.getByTestId('add-new-account-type-bank-account-cash-action')).toBeVisible();
}

test.describe('Banking screen', () => {
  test.beforeEach(async ({ page }) => {
    await openModule(page, 'banking');
  });

  test('TC01 screen loads with accounts area, transactions and filters', async ({ page }) => {
    await expect(page.getByText('Banking', { exact: true }).first()).toBeVisible();
    await expect(page.getByTestId('banking-new-search-input')).toBeVisible();
    await expect(page.getByTestId('banking-new-add-transaction-btn')).toContainText('Add Transaction');
    await expect(
      page
        .getByTestId('banking-new-add-bank-cash-credit-action-2')
        .or(page.getByTestId('banking-new-add-bank-cash-credit-action'))
        .first(),
    ).toBeVisible();
    await expect(page.getByText('All Transactions', { exact: true })).toBeVisible();
    await expect(page.getByTestId('banking-new-period-select').locator('input')).toBeAttached();
    await expect(page.getByTestId('banking-new-source-select').locator('input')).toBeAttached();
    await expect(page.getByTestId('banking-new-icon-2')).toBeVisible();
  });

  test('TC02 search box is disabled (hard-coded in the screen)', async ({ page }) => {
    // BankingNew.jsx renders the search input with a literal `disabled`.
    await expect(page.getByTestId('banking-new-search-input')).toBeDisabled();
  });

  test('TC03 Add Transaction menu lists all transaction types', async ({ page }) => {
    await page.getByTestId('banking-new-add-transaction-btn').click();
    await expect(page.getByTestId('banking-new-add-expense-btn')).toHaveText('Add Expense');
    await expect(page.getByTestId('banking-new-tenant-payment-btn')).toBeDisabled();
    await expect(page.getByTestId('banking-new-self-transfer-btn')).toHaveText('Self Transfer');
    await expect(page.getByTestId('banking-new-vendor-payment-btn')).toHaveText('Vendor Payment');
    await expect(page.getByTestId('banking-new-credit-card-payment-btn')).toHaveText('Credit Card Payment');
    await expect(page.getByTestId('banking-new-investment-btn')).toContainText('Investment');
    // Clicking the button again closes the menu
    await page.getByTestId('banking-new-add-transaction-btn').click();
    await expect(page.getByTestId('banking-new-add-expense-btn')).toHaveCount(0);
  });

  test('TC04 period filter offers options', async ({ page }) => {
    await page.getByTestId('banking-new-period-select').locator('input').click({ force: true });
    await expect(page.getByRole('option').first()).toBeVisible();
    await page.keyboard.press('Escape');
  });
});

test.describe('Add New Account drawer', () => {
  test.beforeEach(async ({ page }) => {
    await openModule(page, 'banking');
    await openAddAccount(page);
  });

  test('TC05 drawer opens on Bank Account with its fields', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Add New Account' })).toBeVisible();
    await expect(page.getByTestId('add-new-account-type-radio')).toBeChecked();
    await expect(page.getByTestId('add-new-account-account-name-display-name-input')).toHaveAttribute('placeholder', 'Enter Account Name');
    await expect(page.getByTestId('add-new-account-bank-name-input')).toHaveAttribute('placeholder', 'Enter Bank Name');
    await expect(page.getByTestId('add-new-account-acc-holder-name-input')).toHaveAttribute('placeholder', 'Enter Holder Name');
    await expect(page.getByTestId('add-new-account-account-number-input')).toHaveAttribute('placeholder', 'Enter Account Number');
    await expect(page.getByTestId('add-new-account-bank-branch-name-input')).toHaveAttribute('placeholder', 'Enter Branch Name');
    await expect(page.getByTestId('add-new-account-ifsc-code-input')).toHaveAttribute('placeholder', 'Enter IFSC Code');
    await expect(page.getByTestId('add-new-account-account-type-select').locator('input')).toBeAttached();
    await expect(page.getByTestId('add-new-account-current-opening-balance-input')).toBeVisible();
    await expect(page.getByTestId('add-new-account-description-remarks-textarea')).toBeVisible();
    await expect(page.getByTestId('add-new-account-submit-bank-btn')).toHaveText('Create');
  });

  test('TC06 bank account: submit empty shows required errors', async ({ page }) => {
    await page.getByTestId('add-new-account-submit-bank-btn').click();
    await expect(page.getByText('Please Enter Account Name', { exact: true })).toBeVisible();
    await expect(page.getByText('Please Enter Bank Name', { exact: true })).toBeVisible();
    await expect(page.getByText('Please Enter Holder Name', { exact: true })).toBeVisible();
    await expect(page.getByTestId('add-new-account-type-bank-account-cash-action')).toBeVisible();
  });

  test('TC07 bank account: input sanitising and account number / name limits', async ({ page }) => {
    await page.getByTestId('add-new-account-bank-name-input').pressSequentially('HDFC1@ Bank');
    await expect(page.getByTestId('add-new-account-bank-name-input')).toHaveValue('HDFC Bank');
    await page.getByTestId('add-new-account-acc-holder-name-input').pressSequentially('Ravi9');
    await expect(page.getByTestId('add-new-account-acc-holder-name-input')).toHaveValue('Ravi');
    await page.getByTestId('add-new-account-ifsc-code-input').pressSequentially('hdfc0-001234xyz');
    await expect(page.getByTestId('add-new-account-ifsc-code-input')).toHaveValue('HDFC0001234');
    await page.getByTestId('add-new-account-current-opening-balance-input').pressSequentially('1a2.5.0');
    await expect(page.getByTestId('add-new-account-current-opening-balance-input')).toHaveValue('12.50');

    const acc = page.getByTestId('add-new-account-account-number-input');
    await acc.pressSequentially('12ab34');
    await expect(acc).toHaveValue('1234');
    await expect(page.getByText('Account Number must be 9–18 digits', { exact: true })).toBeVisible();
    await acc.fill('');
    await acc.pressSequentially('000000000');
    await expect(page.getByText('Account Number cannot be all zeros', { exact: true })).toBeVisible();

    await page.getByTestId('add-new-account-account-name-display-name-input').fill('A'.repeat(31));
    await expect(page.getByText('Maximum 30 characters allowed', { exact: true })).toBeVisible();
  });

  test('TC08 cash account: fields and required errors', async ({ page }) => {
    await page.getByText('Cash Account', { exact: true }).click();
    await expect(page.getByTestId('add-new-account-bank-account-radio')).toBeChecked();
    await expect(page.getByTestId('add-new-account-account-name-display-name-input-2')).toBeVisible();
    await expect(page.getByTestId('add-new-account-cash-account-type-select').locator('input')).toBeAttached();
    await expect(page.getByTestId('add-new-account-responsible-person-select').locator('input')).toBeAttached();
    await expect(page.getByTestId('add-new-account-current-opening-balance-cash-input')).toBeVisible();
    await page.getByTestId('add-new-account-submit-cash-btn').click();
    await expect(page.getByText('Please Enter Account Name', { exact: true })).toBeVisible();
    await expect(page.getByText('Please Select Cash Type', { exact: true })).toBeVisible();
    // Cash type offers Petty Cash / Office Cash
    await page.getByTestId('add-new-account-cash-account-type-select').locator('input').click({ force: true });
    await expect(page.getByRole('option', { name: 'Petty Cash' })).toBeVisible();
    await expect(page.getByRole('option', { name: 'Office Cash' })).toBeVisible();
  });

  test('TC09 credit card option switches the form', async ({ page }) => {
    await page.getByText('Credit Card', { exact: true }).click();
    await expect(page.getByTestId('add-new-account-cash-account-radio')).toBeChecked();
    await expect(page.getByTestId('add-new-account-submit-bank-btn')).toHaveCount(0);
    await expect(page.getByTestId('add-new-account-submit-cash-btn')).toHaveCount(0);
  });

  test('TC10 Cancel and close icon close the drawer', async ({ page }) => {
    await page.getByTestId('add-new-account-cancel-btn').click();
    await expect(page.getByTestId('add-new-account-type-bank-account-cash-action')).toHaveCount(0);
    await openAddAccount(page);
    await page.getByTestId('add-new-account-close-icon').click();
    await expect(page.getByTestId('add-new-account-type-bank-account-cash-action')).toHaveCount(0);
  });

  test('TC11 create a bank account, see its card, then delete it', async ({ page }) => {
    const display = `Etoe ${letters(runId % 1000000)}`;
    await page.getByTestId('add-new-account-account-name-display-name-input').fill(display);
    await page.getByTestId('add-new-account-bank-name-input').fill('Testbank');
    await page.getByTestId('add-new-account-acc-holder-name-input').fill('Etoe Holder');
    await page.getByTestId('add-new-account-account-number-input').fill(String(runId).slice(-12));
    await page.getByTestId('add-new-account-ifsc-code-input').fill('HDFC0001234');
    await page.getByTestId('add-new-account-account-type-select').locator('input').click({ force: true });
    await page.getByRole('option', { name: 'Savings' }).click();
    await page.getByTestId('add-new-account-current-opening-balance-input').fill('0');
    await page.getByTestId('add-new-account-submit-bank-btn').click();

    await expect(page.getByTestId('add-new-account-type-bank-account-cash-action')).toHaveCount(0, { timeout: 20_000 });
    const card = page.locator('[data-testid^="banking-new-balance-action-"]').filter({ hasText: display });
    await expect(card).toHaveCount(1, { timeout: 20_000 });
    await expect(card).toContainText(`Testbank - ${display}`, { ignoreCase: true });

    // Delete the account just created
    await card.locator('[data-testid^="banking-new-action-"]').click();
    await page.locator('[data-testid^="banking-new-delete-btn-"]:visible').click();
    await expect(page.getByText('Are you sure you want to delete this Bank ?')).toBeVisible();
    await page.getByTestId('delete-banking-delete-bank-btn').click();
    await expect(page.getByText('Are you sure you want to delete this Bank ?')).toHaveCount(0, { timeout: 20_000 });
  });
});
