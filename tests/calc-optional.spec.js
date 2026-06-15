// @ts-check
const { test, expect } = require('@playwright/test');
const { fillProjectBasics, calculate, getReportValue, fillRow } = require('./helpers');

// T-006: Load class — connectedVA getter
test('Load.connectedVA = ratedVA × quantity', async ({ page }) => {
  await page.goto('/nec-load-calc.html');
  const cv = await page.evaluate(
    () => new Load({ id: 'x', description: 'X', ratedVA: 1000, quantity: 2 }).connectedVA
  );
  expect(cv).toBe(2000);
});

test.beforeEach(async ({ page }) => {
  await page.goto('/nec-load-calc.html');
  // Default method is Optional; default construction is New
  await fillProjectBasics(page, { state: 'TX' });
});

// TC-01: sqft=1000, SA=2, laundry=1 (defaults), no appliances → totalCalc=7500
test('TC-01: sqft=1000 with no appliances → totalCalc=7,500', async ({ page }) => {
  await page.fill('#sqft', '1000');
  await calculate(page);
  const total = await getReportValue(page, 'total-calc');
  expect(parseInt(total)).toBe(7500);
});

// TC-02: sqft=2500 → generalCalcVA=10,800 (10000 + 2000×0.40)
// Note: ticket originally stated 11,400, but correct NEC math gives 10,800 for SA=2
test('TC-02: sqft=2500, SA=2, laundry=1 → generalCalcVA=10,800', async ({ page }) => {
  await page.fill('#sqft', '2500');
  await calculate(page);
  const sections = page.locator('[data-section-calc]');
  const genCalc = await sections.first().getAttribute('data-section-calc');
  expect(parseInt(genCalc)).toBe(10800);
});

// TC-04: totalCalcVA=48,000 → recService=200A
test('TC-04: totalCalc=48,000 → recService=200A', async ({ page }) => {
  await page.fill('#sqft', '1000'); // gen=7500
  await fillRow(page, 'hvac', 'ac', '40500', '1'); // 40500 @ dfVal=1.0 → 40500
  await calculate(page);
  const service = await getReportValue(page, 'rec-service');
  expect(parseInt(service)).toBe(200);
  const totalCalc = await getReportValue(page, 'total-calc');
  expect(parseInt(totalCalc)).toBe(48000);
});

// TC-05: totalCalcVA=48,001 → ceil=201A → recService=225A
test('TC-05: totalCalc=48,001 → recService=225A', async ({ page }) => {
  await page.fill('#sqft', '1000'); // gen=7500
  await fillRow(page, 'hvac', 'ac', '40501', '1'); // 40501 → total=48001
  await calculate(page);
  const service = await getReportValue(page, 'rec-service');
  expect(parseInt(service)).toBe(225);
});

// TC-24: New construction → Measured Load radio is disabled
test('TC-24: New construction disables Measured radio', async ({ page }) => {
  const measuredRadio = page.locator('input[name="calc-method"][value="measured"]');
  await expect(measuredRadio).toBeDisabled();
});

// TC-25: Existing → New → method resets to Optional, Measured re-disables
test('TC-25: switching Existing→New resets method to Optional', async ({ page }) => {
  await page.click('input[name="new-existing"][value="existing"]');
  await page.click('input[name="calc-method"][value="measured"]');
  await expect(page.locator('input[name="calc-method"][value="measured"]')).toBeChecked();

  await page.click('input[name="new-existing"][value="new"]');
  await expect(page.locator('input[name="calc-method"][value="optional"]')).toBeChecked();
  await expect(page.locator('input[name="calc-method"][value="measured"]')).toBeDisabled();
});

// TC-03: full Optional Method integration — sqft + range + AC → correct totalCalc + recService
// gen: sqft=2000 → lighting=6000, SA=3000, laundry=1500, total=10500 → dfFn=10000+500×0.40=10200
// range@12000 qty=1 → 9600; AC@24000 qty=1 → 24000; total=43800; ampsCalc=ceil(43800/240)=183 → service=200
test('TC-03: full Optional integration (sqft + range + AC) → totalCalc=43,800, recService=200A', async ({ page }) => {
  await page.fill('#sqft', '2000');
  await fillRow(page, 'fixed', 'range', '12000', '1');
  await fillRow(page, 'hvac', 'ac', '24000', '1');
  await calculate(page);
  const totalCalc = parseInt(await getReportValue(page, 'total-calc'));
  expect(totalCalc).toBe(43800);
  const service = parseInt(await getReportValue(page, 'rec-service'));
  expect(service).toBe(200);
});

// TC-18: recService boundary — totalCalcVA=30,000 → exactly 125A → service=125A
test('TC-18: totalCalc=30,000 → 125A exactly → recService=125A', async ({ page }) => {
  await page.fill('#sqft', '1000'); // gen=7500
  await fillRow(page, 'hvac', 'ac', '22500', '1'); // 22500 → total=30000
  await calculate(page);
  const service = parseInt(await getReportValue(page, 'rec-service'));
  expect(service).toBe(125);
  const amps = parseInt(await getReportValue(page, 'total-amps'));
  expect(amps).toBe(125);
});

// TC-19: recService boundary — totalCalcVA=30,001 → ceil=126A → service=150A
test('TC-19: totalCalc=30,001 → 126A → recService=150A', async ({ page }) => {
  await page.fill('#sqft', '1000'); // gen=7500
  await fillRow(page, 'hvac', 'ac', '22501', '1'); // 22501 → total=30001
  await calculate(page);
  const service = parseInt(await getReportValue(page, 'rec-service'));
  expect(service).toBe(150);
});

// TC-44: solar offset reduces totalCalc (Optional method)
test('TC-44: solar PV calcVA is negative and reduces totalCalc', async ({ page }) => {
  await page.fill('#sqft', '1000'); // gen=7500
  await fillRow(page, 'special', 'solar', '5000', '1'); // dfVal=-1.0 → cv=-5000
  await calculate(page);
  const totalCalc = parseInt(await getReportValue(page, 'total-calc'));
  expect(totalCalc).toBe(2500); // 7500 + (-5000)
  const cv = parseInt(
    await page.locator('[data-row-id="solar"] [data-cv]').getAttribute('data-cv')
  );
  expect(cv).toBe(-5000);
});
