// @ts-check
const { test, expect } = require('@playwright/test');
const { fillProjectBasics, calculate, switchTab } = require('./helpers');

test.beforeEach(async ({ page }) => {
  await page.goto('/nec-load-calc.html');
});

// TC-100: Help tab activates on click
test('TC-100: Help tab activates on click', async ({ page }) => {
  await expect(page.locator('#tab-help')).not.toBeVisible();

  await page.click('.tab-btn[data-tab="help"]');

  await expect(page.locator('#tab-help')).toBeVisible();
  await expect(page.locator('.tab-btn[data-tab="help"]')).toHaveClass(/active/);
  await expect(page.locator('.tab-btn[data-tab="inputs"]')).not.toHaveClass(/active/);
  await expect(page.locator('#tab-inputs')).not.toBeVisible();
  await expect(page.locator('#tab-report')).not.toBeVisible();
  await expect(page.locator('#tab-panel')).not.toBeVisible();
});

// TC-101: Help tab excluded from print-report mode
test('TC-101: Help tab excluded from print-report mode', async ({ page }) => {
  await page.click('.tab-btn[data-tab="help"]');
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => { document.body.className = 'print-report'; });

  await expect(page.locator('#tab-help')).toHaveCSS('display', 'none');
  await expect(page.locator('#tab-report')).toHaveCSS('display', 'block');
});

// TC-102: Help tab excluded from print-panel mode
test('TC-102: Help tab excluded from print-panel mode', async ({ page }) => {
  await page.click('.tab-btn[data-tab="help"]');
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => { document.body.className = 'print-panel'; });

  await expect(page.locator('#tab-help')).toHaveCSS('display', 'none');
  await expect(page.locator('#tab-panel')).toHaveCSS('display', 'block');
});

// TC-103: Help tab content renders without errors
test('TC-103: Help tab content renders without console errors', async ({ page }) => {
  const consoleErrors = [];
  page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
  page.on('pageerror', (err) => consoleErrors.push(err.message));

  await page.click('.tab-btn[data-tab="help"]');

  await expect(page.locator('#tab-help table').first()).toBeVisible();
  await expect(page.locator('#tab-help')).toContainText('Quick Reference');
  expect(consoleErrors).toEqual([]);
});

// TC-104: Navigating away from Help tab does not affect calculation state
test('TC-104: visiting Help tab does not alter Report tab content', async ({ page }) => {
  await fillProjectBasics(page, { state: 'CA', sqft: '2000', saCircuits: '2', laundryCircuits: '1' });
  await calculate(page);

  const reportBefore = await page.locator('#tab-report').innerHTML();

  await switchTab(page, 'help');
  await switchTab(page, 'report');

  const reportAfter = await page.locator('#tab-report').innerHTML();
  expect(reportAfter).toBe(reportBefore);
});
