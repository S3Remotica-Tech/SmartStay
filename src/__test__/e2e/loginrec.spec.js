import { test, expect } from '@playwright/test';
import { openApp } from './helpers/auth';

test.use({
  viewport: {
    height: 580,
    width: 1260
  }
});

test('recording-20261128-1122', async ({ page }) => {
  await openApp(page); // logged in, on E2E_HOSTEL
  await page.goto('/dashboard');
});