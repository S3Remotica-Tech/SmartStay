import { test } from '@playwright/test';
import { openModule, gotoModule } from './helpers/nav';

test('probe', async ({ page }) => {
  test.setTimeout(180000);
  await openModule(page, 'bills');
  await page.waitForTimeout(4000);
  const ids = async () => (await page.locator('[data-testid]').evaluateAll(els => els.map(e => e.getAttribute('data-testid')).filter(i => !i.startsWith('sidebar')))).join(' ');
  console.log('BILLS', await ids());
  await page.getByTestId('invoice-statusselect-select').locator('div').first().click();
  console.log('STATUS OPTS', await page.getByRole('option').allInnerTexts());
  await page.keyboard.press('Escape');
  for (const m of ['retainerInvoice', 'recurringBills', 'receipts']) {
    await gotoModule(page, m);
    await page.waitForTimeout(4000);
    console.log(m.toUpperCase(), await ids());
  }
  await page.getByTestId('receipt-new-type-select').locator('div').first().click();
  console.log('RECEIPT TYPE OPTS', await page.getByRole('option').allInnerTexts());
  await gotoModule(page, 'retainerInvoice');
  await page.waitForTimeout(3000);
  await page.getByTestId('booking-selected-bill-status-select').locator('div').first().click();
  console.log('RET STATUS OPTS', await page.getByRole('option').allInnerTexts());
  await page.keyboard.press('Escape');
  await page.getByTestId('booking-month-change-select').locator('div').first().click();
  console.log('RET MONTH OPTS', await page.getByRole('option').allInnerTexts());
});
