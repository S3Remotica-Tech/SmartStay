import { test, expect } from '@playwright/test';
import { openModule } from './helpers/nav';

// Reports (src/Reports/Reports.jsx) and its registers (src/Reports/*Register/).
// Only Invoice, Receipt, Tenant and Expense registers are reachable: the other
// register cards are commented out in Reports.jsx (Bank Transaction, Occupancy,
// Vendor, Electricity, Request, Final Settlement, Complaint), and a direct URL
// redirects to the dashboard, so those cannot be opened from the UI.
// Read-only: no test exports, downloads or saves anything.

// Card order on the Operational tab (reports-action-<idx>).
const REGISTERS = [
  { idx: 0, title: 'Invoice Register', url: /reports\/invoice-register/, prefix: 'invoice-register', filterDrawer: 'invoice-register-filter-filter-system-filter-other-drawer', filterClose: 'invoice-register-filter-close-icon' },
  { idx: 1, title: 'Receipt Register', url: /reports\/receipt-register/, prefix: 'receipt-register', filterDrawer: 'receipt-filter-filter-system-filter-invoice-drawer', filterClose: 'receipt-filter-close-icon' },
  { idx: 2, title: 'Tenant Register', url: /reports\/tenant-register/, prefix: 'tenants-register', filterDrawer: 'tenants-filter-filter-system-filter-tenant-drawer', filterClose: 'tenants-filter-close-icon' },
  { idx: 3, title: 'Expense Register', url: /reports\/expense-register/, prefix: 'expense-register', filterDrawer: 'expense-filter-filter-vendor-payment-status-drawer', filterClose: 'expense-filter-close-icon' },
];

// Opens a register from its card on the reports landing page.
async function openRegister(page, reg) {
  await page.getByTestId(`reports-action-${reg.idx}`).click();
  await expect(page).toHaveURL(reg.url);
  await expect(page.getByRole('heading', { name: reg.title, level: 1 })).toBeVisible();
}

// Types a date range into an antd RangePicker (DD/MM/YYYY) wrapped by `picker`.
async function fillRange(picker, from, to) {
  const inputs = picker.locator('input');
  await inputs.nth(0).click();
  await inputs.nth(0).fill(from);
  await inputs.nth(0).press('Enter');
  await inputs.nth(1).fill(to);
  await inputs.nth(1).press('Enter');
}

test.describe('Reports landing', () => {
  test.beforeEach(async ({ page }) => {
    await openModule(page, 'reports');
  });

  test('TC01 operational tab shows summary cards and register cards', async ({ page }) => {
    await expect(page.getByTestId('reports-active-tab-btn-operational')).toHaveClass(/text-\[#1E45E1\]/);
    for (const label of ['Total Revenue (MTD)', 'Outstanding Amount', 'Active Tenants', 'Occupancy Rate']) {
      await expect(page.getByText(label, { exact: true })).toBeVisible();
    }
    for (const reg of REGISTERS) {
      await expect(page.getByRole('heading', { name: reg.title, level: 3 })).toBeVisible();
      await expect(page.getByTestId(`reports-action-${reg.idx}`)).toContainText('View Report');
    }
  });

  test('TC02 analytical tab lists the analytics cards', async ({ page }) => {
    await page.getByTestId('reports-active-tab-btn-analytical').click();
    await expect(page.getByTestId('reports-active-tab-btn-analytical')).toHaveClass(/text-\[#1E45E1\]/);
    // Dev build shows the analytics cards (qa/prod show "Coming soon").
    for (const title of ['Month vs Month Revenue', 'Collected vs Outstanding', 'Vacant vs Occupied Beds',
      'Monthly Expense Trend', 'Overdue Invoices Trend', 'Complaints Resolved']) {
      await expect(page.getByRole('heading', { name: title })).toBeVisible();
    }
    await expect(page.getByTestId('reports-view-analytics-action-0')).toContainText('View Analytics');

    // Back to operational
    await page.getByTestId('reports-active-tab-btn-operational').click();
    await expect(page.getByText('Total Revenue (MTD)', { exact: true })).toBeVisible();
  });

  test('TC03 date range picker filters the summary', async ({ page }) => {
    const picker = page.getByTestId('reports-date-change-input');
    await fillRange(picker, '01/11/2026', '15/11/2026');
    await expect(picker.locator('input').nth(0)).toHaveValue('01/11/2026');
    await expect(picker.locator('input').nth(1)).toHaveValue('15/11/2026');
    await expect(page.getByText('Total Revenue (MTD)', { exact: true })).toBeVisible();
  });
});

test.describe('Report registers', () => {
  test.beforeEach(async ({ page }) => {
    await openModule(page, 'reports');
  });

  for (const [n, reg] of REGISTERS.entries()) {
    test(`TC${String(4 + n).padStart(2, '0')} ${reg.title} opens with toolbar, filter drawer and back link`, async ({ page }) => {
      await openRegister(page, reg);
      await expect(page.getByText(`Reports / ${reg.title}`)).toBeVisible();
      await expect(page.getByTestId(`${reg.prefix}-date-change-input`)).toBeVisible();
      await expect(page.getByTestId(`${reg.prefix}-export-btn`)).toBeVisible();

      // Filter drawer opens and closes
      await page.getByTestId(`${reg.prefix}-filter-btn`).click();
      const drawer = page.getByTestId(reg.filterDrawer);
      await expect(drawer).toBeVisible();
      await page.getByTestId(reg.filterClose).click();
      await expect(drawer).toBeHidden();

      // Back arrow returns to the reports landing
      await page.getByTestId(`${reg.prefix}-navigate-reports-icon`).click();
      await expect(page.getByTestId('reports-active-tab-btn-operational')).toBeVisible();
    });
  }

  test('TC08 register title dropdown switches between registers', async ({ page }) => {
    await openRegister(page, REGISTERS[0]);
    await page.getByTestId('invoice-register-invoice-register-action').click();
    // Invoice Register's menu: Receipt, Tenant, Expense
    await page.getByTestId('invoice-register-navigate-register-action-0').click();
    await expect(page).toHaveURL(/reports\/receipt-register/);
    await expect(page.getByRole('heading', { name: 'Receipt Register', level: 1 })).toBeVisible();

    await page.getByTestId('receipt-register-receipt-register-action').click();
    await page.getByTestId('receipt-register-navigate-register-action-0').click();
    await expect(page).not.toHaveURL(/reports\/receipt-register/);
    await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('Receipt Register');
  });

  test('TC09 invoice register date range updates the picker', async ({ page }) => {
    await openRegister(page, REGISTERS[0]);
    const picker = page.getByTestId('invoice-register-date-change-input');
    await fillRange(picker, '01/10/2026', '31/10/2026');
    await expect(picker.locator('input').nth(0)).toHaveValue('01/10/2026');
    await expect(picker.locator('input').nth(1)).toHaveValue('31/10/2026');
  });

  test('TC10 invoice register filter: status select, apply shows a chip, reset clears it', async ({ page }) => {
    await openRegister(page, REGISTERS[0]);
    await page.getByTestId('invoice-register-filter-btn').click();
    const drawer = page.getByTestId('invoice-register-filter-filter-system-filter-other-drawer');
    await expect(drawer).toBeVisible();

    await page.getByTestId('invoice-register-filter-tenant-name-input').fill('zzqx');
    await page.getByTestId('invoice-register-filter-apply-btn').click();
    await expect(drawer).toBeHidden();

    // Applied filter shows as a chip with a Reset link
    const reset = page.getByTestId('invoice-register-reset-action');
    await expect(reset).toBeVisible();
    await expect(page.getByText('zzqx')).toBeVisible();
    await reset.click();
    await expect(reset).toBeHidden();
  });

  test('TC11 receipt register filter drawer shows its selects', async ({ page }) => {
    await openRegister(page, REGISTERS[1]);
    await page.getByTestId('receipt-register-filter-btn').click();
    for (const id of ['receipt-filter-invoice-type-select', 'receipt-filter-payment-mode-select',
      'receipt-filter-collected-by-select', 'receipt-filter-period-select']) {
      await expect(page.getByTestId(id).locator('input')).toBeAttached();
    }
    await expect(page.getByTestId('receipt-filter-apply-btn')).toBeVisible();
    await page.getByTestId('receipt-filter-close-icon').click();
  });

  test('TC12 tenant register filter drawer shows its fields', async ({ page }) => {
    await openRegister(page, REGISTERS[2]);
    await page.getByTestId('tenants-register-filter-btn').click();
    await expect(page.getByTestId('tenants-filter-tenant-name-input')).toBeVisible();
    for (const id of ['tenants-filter-tenant-status-select', 'tenants-filter-floor-select',
      'tenants-filter-room-select', 'tenants-filter-sharing-type-select', 'tenants-filter-period-select']) {
      await expect(page.getByTestId(id).locator('input')).toBeAttached();
    }
    await page.getByTestId('tenants-filter-close-icon').click();
  });

  test('TC13 expense register filter drawer shows its selects', async ({ page }) => {
    await openRegister(page, REGISTERS[3]);
    await page.getByTestId('expense-register-filter-btn').click();
    for (const id of ['expense-filter-category-select', 'expense-filter-vendor-select',
      'expense-filter-payment-mode-select', 'expense-filter-period-select']) {
      await expect(page.getByTestId(id).locator('input')).toBeAttached();
    }
    await page.getByTestId('expense-filter-close-icon').click();
  });
});

test.describe('Invoice Register views', () => {
  test.beforeEach(async ({ page }) => {
    await openModule(page, 'reports');
    await openRegister(page, REGISTERS[0]);
  });

  test('TC14 list view is the default and switches to consolidated and back', async ({ page }) => {
    const viewBtn = page.getByTestId('invoice-register-view-menu-open-btn');
    await expect(viewBtn).toContainText('List View');

    await viewBtn.click();
    await expect(page.getByTestId('invoice-register-select-view-action-list')).toHaveAttribute('aria-selected', 'true');
    await page.getByTestId(/invoice-register-select-view-action-(?!list)/).click();
    await expect(viewBtn).toContainText('Consolidated View');
    await expect(page.getByText('Include Fully Paid Tenants & Empty Beds')).toBeVisible();
    await expect(page.getByTestId('consolidated-invoice-table-customize-columns-btn')).toBeVisible();

    await viewBtn.click();
    await page.getByTestId('invoice-register-select-view-action-list').click();
    await expect(viewBtn).toContainText('List View');
    await expect(page.getByTestId('consolidated-invoice-table-customize-columns-btn')).toHaveCount(0);
  });

  test('TC15 consolidated view: include-all switch, customize panel and advanced filters', async ({ page }) => {
    const viewBtn = page.getByTestId('invoice-register-view-menu-open-btn');
    await viewBtn.click();
    await page.getByRole('option', { name: 'Consolidated View' }).click();

    // Include fully-paid / empty beds toggle
    const includeAll = page.getByTestId('consolidated-invoice-table-consolidated-include-all-btn');
    const before = await includeAll.getAttribute('aria-checked');
    await includeAll.click();
    await expect(includeAll).not.toHaveAttribute('aria-checked', before);
    await includeAll.click();
    await expect(includeAll).toHaveAttribute('aria-checked', before);

    // Customize Tabs opens (not saved) and closes
    const customize = page.getByTestId('consolidated-invoice-table-customize-columns-btn');
    await customize.click();
    await expect(page.getByRole('dialog', { name: 'Customize Tabs' })).toBeVisible();
    await expect(page.getByTestId('consolidated-invoice-table-search-columns-input')).toBeVisible();
    await customize.click();
    await expect(page.getByRole('dialog', { name: 'Customize Tabs' })).toHaveCount(0);

    // Filter opens the Advanced Filters drawer
    await page.getByTestId('invoice-register-filter-btn').click();
    await expect(page.getByText('Advanced Filters', { exact: true })).toBeVisible();
    await expect(page.getByTestId('consolidated-filter-drawer-apply-filters-btn')).toBeVisible();
    await page.getByTestId('consolidated-filter-drawer-close-filters-btn').click();
    await expect(page.getByText('Advanced Filters', { exact: true })).toBeHidden();
  });

  test('TC16 consolidated export opens the export settings drawer (no download)', async ({ page }) => {
    await page.getByTestId('invoice-register-view-menu-open-btn').click();
    await page.getByRole('option', { name: 'Consolidated View' }).click();
    const exportBtn = page.getByTestId('invoice-register-export-btn');
    test.skip(await exportBtn.isDisabled(), 'Export disabled for this user');
    await exportBtn.click();
    await expect(page.getByText('Export Pending Collection Sheet').first()).toBeVisible();
    await page.getByTestId('consolidated-export-settings-cancel-btn').click();
    await expect(page.getByTestId('consolidated-export-settings-cancel-btn')).toBeHidden();
  });
});
