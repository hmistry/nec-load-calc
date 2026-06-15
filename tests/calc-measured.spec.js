// @ts-check
const { test, expect } = require('@playwright/test');
const { fillProjectBasics, calculate, getReportValue, fillRow } = require('./helpers');

test.beforeEach(async ({ page }) => {
  await page.goto('/nec-load-calc.html');
  // sqft is required by validation even though measured method doesn't use it
  await fillProjectBasics(page, { state: 'TX', sqft: '1000', isExisting: true, method: 'measured' });
});

// TC-20: Measured 15kW → totalCalc=18,750 (15000×1.25)
test('TC-20: measured 15kW → totalCalc=18,750', async ({ page }) => {
  await page.fill('#measured-kw', '15');
  await calculate(page);
  const total = parseInt(await getReportValue(page, 'total-calc'));
  expect(total).toBe(18750);
});

// TC-21: Measured 15kW + 5000VA additional → totalCalc=23,750
test('TC-21: measured 15kW + 5000VA additional → totalCalc=23,750', async ({ page }) => {
  await page.fill('#measured-kw', '15');
  await page.fill('#measured-add-va', '5000');
  await calculate(page);
  const total = parseInt(await getReportValue(page, 'total-calc'));
  expect(total).toBe(23750);
});

// TC-22: Measured 10kW + range@12000 qty=1 → totalCalc=22,100
// 10000×1.25=12500 + rangeCalcVA(12000,1)=9600 = 22100
test('TC-22: measured 10kW + range → totalCalc=22,100', async ({ page }) => {
  await page.fill('#measured-kw', '10');
  await fillRow(page, 'fixed', 'range', '12000', '1');
  await calculate(page);
  const total = parseInt(await getReportValue(page, 'total-calc'));
  expect(total).toBe(22100);
});

// TC-23: Measured + AC (HVAC) → AC is NOT included in totalCalc
// Measured method ignores HVAC loads
test('TC-23: measured method ignores HVAC loads (AC not in totalCalc)', async ({ page }) => {
  await page.fill('#measured-kw', '10'); // → 12500
  await fillRow(page, 'hvac', 'ac', '24000', '1'); // would add 24000 if included
  await calculate(page);
  const total = parseInt(await getReportValue(page, 'total-calc'));
  expect(total).toBe(12500); // AC excluded
});

// Measured method label appears in report
test('Measured method result has correct method label', async ({ page }) => {
  await page.fill('#measured-kw', '10');
  await calculate(page);
  const titleText = await page.locator('#rpt-stamp').innerText();
  expect(titleText).toContain('Measured');
});

// measuredAddVA=0: additional load section omitted
test('measuredAddVA=0 omits additional load section', async ({ page }) => {
  await page.fill('#measured-kw', '10');
  await calculate(page);
  // Should have only 1 section (existing demand)
  const sectionCount = await page.locator('[data-section-calc]').count();
  expect(sectionCount).toBe(1);
});
