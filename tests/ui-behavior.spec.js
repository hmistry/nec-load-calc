// @ts-check
const { test, expect } = require('@playwright/test');
const { fillProjectBasics, calculateExpectAlert, calculate } = require('./helpers');

test.beforeEach(async ({ page }) => {
  await page.goto('/nec-load-calc.html');
});

// TC-94: Tab switching shows the correct panel
test('TC-94: tab buttons show the correct panel', async ({ page }) => {
  // Initially Load Calculator (inputs) is active
  await expect(page.locator('#tab-inputs')).toBeVisible();
  await expect(page.locator('#tab-report')).not.toBeVisible();
  await expect(page.locator('#tab-panel')).not.toBeVisible();

  // Click Report tab
  await page.click('.tab-btn[data-tab="report"]');
  await expect(page.locator('#tab-report')).toBeVisible();
  await expect(page.locator('#tab-inputs')).not.toBeVisible();
  await expect(page.locator('#tab-panel')).not.toBeVisible();

  // Click Panel Schedule tab
  await page.click('.tab-btn[data-tab="panel"]');
  await expect(page.locator('#tab-panel')).toBeVisible();
  await expect(page.locator('#tab-inputs')).not.toBeVisible();
  await expect(page.locator('#tab-report')).not.toBeVisible();

  // Back to Load Calculator
  await page.click('.tab-btn[data-tab="inputs"]');
  await expect(page.locator('#tab-inputs')).toBeVisible();
  await expect(page.locator('#tab-report')).not.toBeVisible();
  await expect(page.locator('#tab-panel')).not.toBeVisible();
});

// TC-85: qty=0 adds .disabled-row to load row
test('TC-85: range qty=0 row has .disabled-row class', async ({ page }) => {
  const row = page.locator('#fixed-list .load-grid-row[data-id="range"]');
  await expect(row).toHaveClass(/disabled-row/);
});

// TC-86: qty=1 removes .disabled-row
test('TC-86: range qty=1 removes .disabled-row class', async ({ page }) => {
  const row = page.locator('#fixed-list .load-grid-row[data-id="range"]');
  await row.locator('.load-qty').fill('1');
  await expect(row).not.toHaveClass(/disabled-row/);
});

// TC-87: Calculate with no state → alert contains "State is required"
test('TC-87: validate — missing state shows alert', async ({ page }) => {
  await page.fill('#sqft', '1000');
  const msg = await calculateExpectAlert(page);
  expect(msg).toContain('State is required');
});

// TC-88: Calculate with sqft=0 → alert contains "Gross floor area"
test('TC-88: validate — sqft=0 shows alert', async ({ page }) => {
  await page.selectOption('#proj-state', 'CA');
  await page.fill('#sqft', '0');
  const msg = await calculateExpectAlert(page);
  expect(msg).toContain('Gross floor area');
});

// TC-89: Measured + measuredKW=0 → alert contains "Measured demand"
test('TC-89: validate — measured method with kW=0 shows alert', async ({ page }) => {
  await page.selectOption('#proj-state', 'CA');
  await page.fill('#sqft', '1000');
  await page.click('input[name="new-existing"][value="existing"]');
  await page.click('input[name="calc-method"][value="measured"]');
  const msg = await calculateExpectAlert(page);
  expect(msg).toContain('Measured demand');
});

// TC-90: select CA → code dropdown = CA2022, banner visible
test('TC-90: state=CA auto-sets code to CA2022 and shows banner', async ({ page }) => {
  await page.selectOption('#proj-state', 'CA');
  await expect(page.locator('#code-select')).toHaveValue('CA2022');
  await expect(page.locator('#code-info-banner')).toBeVisible();
});

// TC-91: select TX → code dropdown = TX2023
test('TC-91: state=TX auto-sets code to TX2023', async ({ page }) => {
  await page.selectOption('#proj-state', 'TX');
  await expect(page.locator('#code-select')).toHaveValue('TX2023');
});

// TC-92: select MA → code dropdown = NEC2020
test('TC-92: state=MA auto-sets code to NEC2020', async ({ page }) => {
  await page.selectOption('#proj-state', 'MA');
  await expect(page.locator('#code-select')).toHaveValue('NEC2020');
});

// TC-93: select CA then override code → mismatch banner visible
test('TC-93: overriding auto-detected code shows mismatch banner', async ({ page }) => {
  await page.selectOption('#proj-state', 'CA');
  await page.selectOption('#code-select', 'NEC2023');
  await expect(page.locator('#code-mismatch-banner')).toBeVisible();
});

// TC-95: Pre-populate → Tab 3 active
test('TC-95: pre-populate button switches to Panel Schedule tab', async ({ page }) => {
  await fillProjectBasics(page, { state: 'TX', sqft: '1000' });
  await calculate(page);
  await page.click('#btn-populate-panel');
  await expect(page.locator('#tab-panel')).toBeVisible();
  await expect(page.locator('#tab-report')).not.toBeVisible();
});

// TC-96: Add Custom Load → new row in #custom-list
test('TC-96: Add Custom Load appends a row to #custom-list', async ({ page }) => {
  await expect(page.locator('#custom-list .load-grid-row')).toHaveCount(0);
  await page.click('#add-custom');
  await expect(page.locator('#custom-list .load-grid-row')).toHaveCount(1);
  await page.click('#add-custom');
  await expect(page.locator('#custom-list .load-grid-row')).toHaveCount(2);
});

// TC-97: clicking ✕ removes the custom row
test('TC-97: ✕ button removes the custom row', async ({ page }) => {
  await page.click('#add-custom');
  await page.click('#add-custom');
  await expect(page.locator('#custom-list .load-grid-row')).toHaveCount(2);
  await page.locator('#custom-list .load-grid-row').first().locator('.btn-remove').click();
  await expect(page.locator('#custom-list .load-grid-row')).toHaveCount(1);
});

// TC-94b: Active tab button gets .active class
test('TC-94b: active tab button reflects the selected tab', async ({ page }) => {
  await expect(page.locator('.tab-btn[data-tab="inputs"]')).toHaveClass(/active/);

  await page.click('.tab-btn[data-tab="report"]');
  await expect(page.locator('.tab-btn[data-tab="report"]')).toHaveClass(/active/);
  await expect(page.locator('.tab-btn[data-tab="inputs"]')).not.toHaveClass(/active/);

  await page.click('.tab-btn[data-tab="panel"]');
  await expect(page.locator('.tab-btn[data-tab="panel"]')).toHaveClass(/active/);
  await expect(page.locator('.tab-btn[data-tab="report"]')).not.toHaveClass(/active/);
});
