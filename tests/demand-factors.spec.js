// @ts-check
const { test, expect } = require('@playwright/test');
const { fillProjectBasics, calculate, fillRow, getRowCalcVA } = require('./helpers');

test.beforeEach(async ({ page }) => {
  await page.goto('/nec-load-calc.html');
  await fillProjectBasics(page, { state: 'TX', sqft: '500' });
});

// ── Range / Cooktop / Oven (NEC Tbl 220.55) ──────────────────────────────────

// TC-30: range qty=1 @12000VA → calcVA=9,600 (80%)
test('TC-30: range qty=1 @12000 → calcVA=9,600 (80%)', async ({ page }) => {
  await fillRow(page, 'fixed', 'range', '12000', '1');
  await calculate(page);
  const cv = await getRowCalcVA(page, 'range');
  expect(cv).toBe(9600);
});

// TC-31: range@12000 qty=1 + oven@5000 qty=1 → combined=17000; sum=12,750 (75%)
test('TC-31: range+oven combined → sum calcVA=12,750 (75%)', async ({ page }) => {
  await fillRow(page, 'fixed', 'range', '12000', '1');
  await fillRow(page, 'fixed', 'oven', '5000', '1');
  await calculate(page);
  const rangeCv = await getRowCalcVA(page, 'range');
  const ovenCv = await getRowCalcVA(page, 'oven');
  expect(rangeCv + ovenCv).toBe(12750);
});

// TC-32: cooktop qty=6 @7200VA → combined=43,200; calcVA=25,488 (59%)
test('TC-32: cooktop qty=6 @7200 → calcVA=25,488 (59%)', async ({ page }) => {
  await fillRow(page, 'fixed', 'cooktop', '7200', '6');
  await calculate(page);
  const cv = await getRowCalcVA(page, 'cooktop');
  expect(cv).toBe(25488);
});

// TC-33: range qty=7 @12000 → combined=84,000; calcVA=47,880 (57%)
test('TC-33: range qty=7 @12000 → calcVA=47,880 (57%)', async ({ page }) => {
  await fillRow(page, 'fixed', 'range', '12000', '7');
  await calculate(page);
  const cv = await getRowCalcVA(page, 'range');
  expect(cv).toBe(47880);
});

// TC-34: range qty=20 @12000 → combined=240,000; calcVA=96,000 (40% floor)
test('TC-34: range qty=20 @12000 → calcVA=96,000 (40% floor)', async ({ page }) => {
  await fillRow(page, 'fixed', 'range', '12000', '20');
  await calculate(page);
  const cv = await getRowCalcVA(page, 'range');
  expect(cv).toBe(96000);
});

// ── Dryers (NEC Tbl 220.54) ──────────────────────────────────────────────────

// TC-35: dryer qty=1 @5000VA → calcVA=5,000 (100%)
test('TC-35: dryer qty=1 @5000 → calcVA=5,000 (100%)', async ({ page }) => {
  await fillRow(page, 'fixed', 'dryer', '5000', '1');
  await calculate(page);
  const cv = await getRowCalcVA(page, 'dryer');
  expect(cv).toBe(5000);
});

// TC-36: dryer qty=5 @5000VA → calcVA=20,000 (80%)
test('TC-36: dryer qty=5 @5000 → calcVA=20,000 (80%)', async ({ page }) => {
  await fillRow(page, 'fixed', 'dryer', '5000', '5');
  await calculate(page);
  const cv = await getRowCalcVA(page, 'dryer');
  expect(cv).toBe(20000);
});

// TC-37: dryer qty=6 @5000VA → calcVA=21,000 (70%)
test('TC-37: dryer qty=6 @5000 → calcVA=21,000 (70%)', async ({ page }) => {
  await fillRow(page, 'fixed', 'dryer', '5000', '6');
  await calculate(page);
  const cv = await getRowCalcVA(page, 'dryer');
  expect(cv).toBe(21000);
});

// TC-38: dryer qty=7 @5000VA → calcVA=22,750 (65%)
test('TC-38: dryer qty=7 @5000 → calcVA=22,750 (65%)', async ({ page }) => {
  await fillRow(page, 'fixed', 'dryer', '5000', '7');
  await calculate(page);
  const cv = await getRowCalcVA(page, 'dryer');
  expect(cv).toBe(22750);
});

// ── Small Appliances (NEC 220.53, per-type) ───────────────────────────────────

// TC-39: dishwasher=1 + disposal=1 + microwave=1 → each at 100% (qty<4 per type)
test('TC-39: 3 appliance types at qty=1 each → all at 100%', async ({ page }) => {
  await fillRow(page, 'fixed', 'dishwasher', '1500', '1');
  await fillRow(page, 'fixed', 'disposal',   '900',  '1');
  await fillRow(page, 'fixed', 'microwave',  '1500', '1');
  await calculate(page);
  const dish = await getRowCalcVA(page, 'dishwasher');
  const disp = await getRowCalcVA(page, 'disposal');
  const micro = await getRowCalcVA(page, 'microwave');
  expect(dish).toBe(1500); // 100%
  expect(disp).toBe(900);  // 100%
  expect(micro).toBe(1500); // 100%
});

// TC-40: 4 appliance types at qty=1 each → all at 75% (totalQty=4 ≥ 4 across types per NEC 220.53)
// dishwasher: 1500×0.75=1125; disposal: 900×0.75=675; microwave: 1500×0.75=1125; compactor: 1500×0.75=1125
test('TC-40: 4 appliance types at qty=1 each → all at 75% (total qty ≥ 4)', async ({ page }) => {
  await fillRow(page, 'fixed', 'dishwasher', '1500', '1');
  await fillRow(page, 'fixed', 'disposal',   '900',  '1');
  await fillRow(page, 'fixed', 'microwave',  '1500', '1');
  await fillRow(page, 'fixed', 'compactor',  '1500', '1');
  await calculate(page);
  const dish = await getRowCalcVA(page, 'dishwasher');
  const disp = await getRowCalcVA(page, 'disposal');
  const comp = await getRowCalcVA(page, 'compactor');
  expect(dish).toBe(1125); // 1500 × 75%
  expect(disp).toBe(675);  // 900 × 75%
  expect(comp).toBe(1125); // 1500 × 75%
});

// Verify 75% applies when a single appliance type has qty≥4
test('NEC 220.53: single type qty=4 → 75% demand factor', async ({ page }) => {
  await fillRow(page, 'fixed', 'dishwasher', '1500', '4'); // 4×1500=6000 → 75%=4500
  await calculate(page);
  const cv = await getRowCalcVA(page, 'dishwasher');
  expect(cv).toBe(4500);
});

// ── HVAC (NEC 220.60) ────────────────────────────────────────────────────────

// TC-41: AC@45000 + elec-heat@30000 → only AC in HVAC section (largest connectedVA)
test('TC-41: AC+elec-heat → only AC in report; note contains [Largest per NEC 220.60]', async ({ page }) => {
  await fillRow(page, 'hvac', 'ac',        '45000', '1');
  await fillRow(page, 'hvac', 'elec-heat', '30000', '1');
  await calculate(page);
  await expect(page.locator('[data-row-id="elec-heat"]')).not.toBeVisible();
  await expect(page.locator('[data-row-id="ac"]')).toBeVisible();
  const noteText = await page.locator('[data-row-id="ac"]').innerText();
  expect(noteText).toContain('[Largest per NEC 220.60]');
});

// TC-42: elec-heat only @30000 → calcVA=19,500 (65%)
test('TC-42: elec-heat @30000 → calcVA=19,500 (65%)', async ({ page }) => {
  await fillRow(page, 'hvac', 'elec-heat', '30000', '1');
  await calculate(page);
  const cv = await getRowCalcVA(page, 'elec-heat');
  expect(cv).toBe(19500);
});

// TC-43: all HVAC qty=0 → no HVAC section in report
test('TC-43: all HVAC qty=0 → HVAC section omitted from report', async ({ page }) => {
  await calculate(page);
  const sectionHeadings = await page.locator('.sec-head').allInnerTexts();
  const hasHvac = sectionHeadings.some(h => h.includes('HVAC'));
  expect(hasHvac).toBe(false);
});

// ── Special Loads ─────────────────────────────────────────────────────────────

// TC-44: solar qty=1 @10000VA → calcVA=-10,000
test('TC-44: solar @10000 → calcVA=-10,000 (negative offset)', async ({ page }) => {
  await fillRow(page, 'special', 'solar', '10000', '1');
  await calculate(page);
  const cv = await getRowCalcVA(page, 'solar');
  expect(cv).toBe(-10000);
});

// TC-45: waterheater qty=1 @4500VA → calcVA=4,500 (100%)
test('TC-45: waterheater @4500 → calcVA=4,500 (100%)', async ({ page }) => {
  await fillRow(page, 'fixed', 'waterheater', '4500', '1');
  await calculate(page);
  const cv = await getRowCalcVA(page, 'waterheater');
  expect(cv).toBe(4500);
});
