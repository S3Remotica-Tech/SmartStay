import { expect } from '@playwright/test';
import { openApp } from './auth';

// Sidebar modules → the group button that must be expanded (if any) and the link.
// A direct URL redirects to the dashboard, so tests always navigate by clicking.
export const MODULES = {
  home: { link: 'sidebar-home-link', url: /dashboard/ },
  payingGuest: { group: 'sidebar-manage-btn', link: 'sidebar-paying-guest-link', url: /paying-guest/ },
  tenant: { group: 'sidebar-manage-btn', link: 'sidebar-tenant-link', url: /tenant/ },
  assets: { group: 'sidebar-manage-btn', link: 'sidebar-assets-link', url: /asset/ },
  vendor: { group: 'sidebar-manage-btn', link: 'sidebar-vendor-link', url: /vendor/ },
  banking: { link: 'sidebar-banking-link', url: /banking/ },
  bills: { group: 'sidebar-billing-payments-btn', link: 'sidebar-bills-link', url: /invoice/ },
  retainerInvoice: { group: 'sidebar-billing-payments-btn', link: 'sidebar-retainer-invoice-link', url: /retainer-invoice/ },
  recurringBills: { group: 'sidebar-billing-payments-btn', link: 'sidebar-recurring-bills-link', url: /recurring/ },
  receipts: { group: 'sidebar-billing-payments-btn', link: 'sidebar-receipts-link', url: /receipts/ },
  electricity: { link: 'sidebar-electricity-link', url: /electricity/ },
  complaints: { group: 'sidebar-service-desk-btn', link: 'sidebar-compliants-link', url: /compliance/ },
  requests: { group: 'sidebar-service-desk-btn', link: 'sidebar-requests-link', url: /requests/ },
  expenses: { link: 'sidebar-expenses-link', url: /expense/ },
  reports: { link: 'sidebar-reports-link', url: /reports/ },
  // sidebar-settings-link exists only in the mobile drawer; desktop uses the right-panel icon.
  settings: { link: 'sidebar-page-click-setting-new-design-link', url: /settings/ },
};

// Clicks through the sidebar to a module (expanding its group only if collapsed).
export async function gotoModule(page, name) {
  const mod = MODULES[name];
  if (!mod) throw new Error(`Unknown module "${name}". Known: ${Object.keys(MODULES).join(', ')}`);
  if (mod.group) {
    const group = page.getByTestId(mod.group);
    if ((await group.getAttribute('aria-expanded')) !== 'true') await group.click();
  }
  await page.getByTestId(mod.link).click();
  await expect(page).toHaveURL(mod.url);
}

// Opens the app (logged in, on E2E_HOSTEL) and goes to a module.
export async function openModule(page, name) {
  await openApp(page);
  await gotoModule(page, name);
}

// Unique values per run: the app rejects duplicate names/mobiles.
export const runId = Date.now();
export const letters = (n) => n.toString(26).replace(/\d/g, (d) => 'qrstuvwxyz'[d]); // names reject digits
export const uniqueName = (prefix) => `${prefix} ${letters(runId % 1000000)}`;
export const uniqueMobile = () => `9${String(runId).slice(-9)}`;
