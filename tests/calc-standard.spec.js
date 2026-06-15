// @ts-check
const { test, expect } = require('@playwright/test');
const { fillProjectBasics, calculate, getReportValue } = require('./helpers');

test.beforeEach(async ({ page }) => {
  await page.goto('/nec-load-calc.html');
  await fillProjectBasics(page, { state: 'TX', method: 'standard' });
});

// TC-10: Standard, sqft=500, SA=2, laundry=1 → generalCalcVA=4,050
// total VA = 1500+3000+1500=6000; lightingDemand(6000)=3000+(3000×0.35)=4050
test('TC-10: Standard sqft=500 → generalCalcVA=4,050', async ({ page }) => {
  await page.fill('#sqft', '500');
  await calculate(page);
  const sections = page.locator('[data-section-calc]');
  const genCalc = parseInt(await sections.first().getAttribute('data-section-calc'));
  expect(genCalc).toBe(4050);
});

// TC-11: Standard, sqft=2000, SA=2, laundry=1 → generalCalcVA=5,625
// total VA = 6000+3000+1500=10500; lightingDemand(10500)=3000+(7500×0.35)=5625
test('TC-11: Standard sqft=2000 → generalCalcVA=5,625', async ({ page }) => {
  await page.fill('#sqft', '2000');
  await calculate(page);
  const sections = page.locator('[data-section-calc]');
  const genCalc = parseInt(await sections.first().getAttribute('data-section-calc'));
  expect(genCalc).toBe(5625);
});

// TC-12: Standard, sqft=40000 → three-tier lighting reduction
// total VA = 120000+3000+1500=124500
// lightingDemand(124500) = 3000 + (120000-3000)×0.35 + (124500-120000)×0.25
//                        = 3000 + 40950 + 1125 = 45075
test('TC-12: Standard sqft=40000 → three-tier reduction applies', async ({ page }) => {
  await page.fill('#sqft', '40000');
  await calculate(page);
  const sections = page.locator('[data-section-calc]');
  const genCalc = parseInt(await sections.first().getAttribute('data-section-calc'));
  expect(genCalc).toBe(45075);
});

// TC-13: Standard method with same appliances as TC-03 → different totalCalc than Optional
// gen: sqft=2000, total=10500 → lightingDemand(10500)=5625; range=9600; AC=24000; total=39225
test('TC-13: Standard same inputs as TC-03 → totalCalc=39,225 (differs from Optional 43,800)', async ({ page }) => {
  await page.fill('#sqft', '2000');
  await page.locator('#fixed-list .load-grid-row[data-id="range"] .load-va').fill('12000');
  await page.locator('#fixed-list .load-grid-row[data-id="range"] .load-qty').fill('1');
  await page.locator('#hvac-list .load-grid-row[data-id="ac"] .load-va').fill('24000');
  await page.locator('#hvac-list .load-grid-row[data-id="ac"] .load-qty').fill('1');
  await calculate(page);
  const totalCalc = parseInt(await getReportValue(page, 'total-calc'));
  expect(totalCalc).toBe(39225);
});

// TC-14: Standard tier boundary — sqft=1000 → lighting=3000, total gen=7500
// lightingDemand(7500) = 3000 + 4500×0.35 = 4575 (first 3000 at 100%, remainder at 35%)
test('TC-14: Standard tier boundary sqft=1000 → generalCalcVA=4,575', async ({ page }) => {
  await page.fill('#sqft', '1000');
  await calculate(page);
  const genCalc = parseInt(
    await page.locator('[data-section-calc]').first().getAttribute('data-section-calc')
  );
  expect(genCalc).toBe(4575);
});

// Verify Standard and Optional produce different generalCalcVA for same inputs
test('Standard generalCalcVA differs from Optional for sqft=2000', async ({ page }) => {
  await page.fill('#sqft', '2000');
  await calculate(page);
  const genCalc = parseInt(
    await page.locator('[data-section-calc]').first().getAttribute('data-section-calc')
  );
  // Standard: 5625; Optional would be: 10000+(10500-10000)×0.40=10200
  expect(genCalc).toBe(5625);
  expect(genCalc).not.toBe(10200);
});
