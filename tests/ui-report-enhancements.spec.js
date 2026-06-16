// @ts-check
const { test, expect } = require('@playwright/test');
const { fillProjectBasics, calculate } = require('./helpers');

test.beforeEach(async ({ page }) => {
  await page.goto('/nec-load-calc.html');
});

// TC-98: custom load desc blur → Title Case applied
test('TC-98: custom load description applies Title Case on blur', async ({ page }) => {
  await page.click('#add-custom');
  const descInput = page.locator('#custom-list .load-desc').first();
  await descInput.fill('smith kitchen panel');
  await descInput.blur();
  await expect(descInput).toHaveValue('Smith Kitchen Panel');
});

// TC-99: two custom rows; each desc formatted independently on blur
test('TC-99: two custom rows each apply Title Case independently', async ({ page }) => {
  await page.click('#add-custom');
  await page.click('#add-custom');
  const descs = page.locator('#custom-list .load-desc');
  await descs.nth(0).fill('basement panel lights');
  await descs.nth(0).blur();
  await descs.nth(1).fill('HVAC UNIT');
  await descs.nth(1).blur();
  await expect(descs.nth(0)).toHaveValue('Basement Panel Lights');
  await expect(descs.nth(1)).toHaveValue('Hvac Unit');
});

// TC-100: Residential disclaimer appears in Report tab only after a report is rendered
test('TC-100: Report tab shows residential disclaimer with NEC Article 220 after calculation', async ({ page }) => {
  // Disclaimer must NOT be present before a calculation is run
  await page.click('.tab-btn[data-tab="report"]');
  await expect(page.locator('#rpt-residential-disclaimer')).not.toBeVisible();

  // After calculation, disclaimer appears below the engineering estimate alert
  await page.click('.tab-btn[data-tab="inputs"]');
  await fillProjectBasics(page, { state: 'CA', sqft: '1000' });
  await calculate(page);
  await expect(page.locator('#rpt-residential-disclaimer')).toBeVisible();
  await expect(page.locator('#rpt-residential-disclaimer')).toContainText('NEC Article 220');
});

// TC-101: service-size=auto → title "Recommended Service"
test('TC-101: service-size=auto shows "Recommended Service" title', async ({ page }) => {
  await fillProjectBasics(page, { state: 'CA', sqft: '1000' });
  await calculate(page);
  await expect(page.locator('#rpt-service-title')).toHaveText('Recommended Service');
  const recSvc = await page.locator('[data-rec-service]').getAttribute('data-rec-service');
  expect(parseInt(recSvc)).toBeGreaterThan(0);
});

// TC-102: service-size=200, calculated<200 → "User Specified Service" title; displayed value 200; sub-label contains "Recommended Size:"
test('TC-102: service-size=200 shows "User Specified Service" with recommendation sub-label', async ({ page }) => {
  await fillProjectBasics(page, { state: 'CA', sqft: '1000' });
  await page.selectOption('#service-size', '200');
  await calculate(page);
  await expect(page.locator('#rpt-service-title')).toHaveText('User Specified Service');
  await expect(page.locator('.svc-box.primary .svc-value')).toContainText('200');
  await expect(page.locator('#rpt-service-sub')).toContainText('Recommended Size:');
});

// TC-103: service-size=100, calculated>100 → sub-label contains undersized recommendation
test('TC-103: undersized service-size=100 shows correct Recommended Size in sub-label', async ({ page }) => {
  await fillProjectBasics(page, { state: 'CA', sqft: '1000' });
  // Set AC load to push calc well above 100A
  const acRow = page.locator('#hvac-list .load-grid-row[data-id="ac"]');
  await acRow.locator('.load-va').fill('40500');
  await acRow.locator('.load-qty').fill('1');
  await page.selectOption('#service-size', '100');
  await calculate(page);
  await expect(page.locator('#rpt-service-title')).toHaveText('User Specified Service');
  const sub = page.locator('#rpt-service-sub');
  await expect(sub).toContainText('Recommended Size:');
  // The recommended size should be larger than 100A
  const subText = await sub.textContent();
  const match = subText.match(/Recommended Size:\s*(\d+)A/);
  expect(match).not.toBeNull();
  expect(parseInt(match[1])).toBeGreaterThan(100);
});

// TC-104 (regression): data-rec-service still holds calculated value when service-size=auto
test('TC-104: data-rec-service holds calculated value in auto mode', async ({ page }) => {
  await fillProjectBasics(page, { state: 'CA', sqft: '1000' });
  await page.selectOption('#service-size', 'auto');
  await calculate(page);
  const recSvc = await page.locator('[data-rec-service]').getAttribute('data-rec-service');
  // data-rec-service should be a valid amp value, not user input
  expect(parseInt(recSvc)).toBeGreaterThan(0);
  await expect(page.locator('#rpt-service-title')).toHaveText('Recommended Service');
});
