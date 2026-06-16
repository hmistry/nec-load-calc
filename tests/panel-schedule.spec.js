// @ts-check
const { test, expect } = require('@playwright/test');
const { fillProjectBasics, calculate, switchTab, fillRow } = require('./helpers');

test.beforeEach(async ({ page }) => {
  await page.goto('/nec-load-calc.html');
});

// ── Slot locking: 2P (TC-50 through TC-53) ────────────────────────

// TC-50: select 2P on slot L0 → next slot (L1) locked and disabled
test('TC-50: select 2P on L0 → L1 select is disabled with value locked', async ({ page }) => {
  await switchTab(page, 'panel');
  await page.selectOption('select[data-key="L0"][data-f="type"]', '2P');
  const lockedSel = page.locator('select[data-key="L1"][data-f="type"]');
  await expect(lockedSel).toBeDisabled();
  await expect(lockedSel).toHaveValue('locked');
});

// TC-51: locked slot select is disabled (no further interaction possible)
test('TC-51: locked slot L1 select is disabled', async ({ page }) => {
  await switchTab(page, 'panel');
  await page.selectOption('select[data-key="L0"][data-f="type"]', '2P');
  await expect(page.locator('select[data-key="L1"][data-f="type"]')).toBeDisabled();
});

// TC-52: 2P at last L slot (L19 in a 40-slot panel) → alert; reverts to 1P
test('TC-52: 2P at last L slot shows alert and reverts type to 1P', async ({ page }) => {
  await switchTab(page, 'panel');
  let alertMsg = '';
  page.once('dialog', async d => { alertMsg = d.message(); await d.accept(); });
  await page.selectOption('select[data-key="L19"][data-f="type"]', '2P');
  await page.waitForTimeout(100);
  expect(alertMsg).toContain('Cannot place 2P');
  await expect(page.locator('select[data-key="L19"][data-f="type"]')).toHaveValue('1P');
});

// TC-53: change L0 from 2P back to 1P → L1 becomes editable again
test('TC-53: undo 2P on L0 → L1 becomes editable 1P', async ({ page }) => {
  await switchTab(page, 'panel');
  await page.selectOption('select[data-key="L0"][data-f="type"]', '2P');
  await expect(page.locator('select[data-key="L1"][data-f="type"]')).toBeDisabled();
  await page.selectOption('select[data-key="L0"][data-f="type"]', '1P');
  const sel = page.locator('select[data-key="L1"][data-f="type"]');
  await expect(sel).not.toBeDisabled();
  await expect(sel).toHaveValue('1P');
});

// ── Slot locking: 3P (TC-54 through TC-56) ────────────────────────

// TC-54: 3P on L0 → L1 and L2 both locked
test('TC-54: select 3P on L0 locks L1 and L2', async ({ page }) => {
  await switchTab(page, 'panel');
  await page.selectOption('select[data-key="L0"][data-f="type"]', '3P');
  await expect(page.locator('select[data-key="L1"][data-f="type"]')).toBeDisabled();
  await expect(page.locator('select[data-key="L2"][data-f="type"]')).toBeDisabled();
});

// TC-55: 3P when only one free adjacent slot exists → alert; reverts to 1P
// L[18] has L[19] but no L[20] in a 40-slot panel (20 L slots, indices 0-19)
test('TC-55: 3P with only one free adjacent slot shows alert and reverts', async ({ page }) => {
  await switchTab(page, 'panel');
  let alertMsg = '';
  page.once('dialog', async d => { alertMsg = d.message(); await d.accept(); });
  await page.selectOption('select[data-key="L18"][data-f="type"]', '3P');
  await page.waitForTimeout(100);
  expect(alertMsg).toContain('Cannot place 3P');
  await expect(page.locator('select[data-key="L18"][data-f="type"]')).toHaveValue('1P');
});

// TC-56: undo 3P on L0 → L1 and L2 both unlocked and editable
test('TC-56: undo 3P on L0 → L1 and L2 unlocked', async ({ page }) => {
  await switchTab(page, 'panel');
  await page.selectOption('select[data-key="L0"][data-f="type"]', '3P');
  await page.selectOption('select[data-key="L0"][data-f="type"]', '1P');
  await expect(page.locator('select[data-key="L1"][data-f="type"]')).not.toBeDisabled();
  await expect(page.locator('select[data-key="L2"][data-f="type"]')).not.toBeDisabled();
});

// ── Tandem (TC-57 through TC-58) ──────────────────────────────────

// TC-57: TanA on L0 → Row B inputs appear in DOM
test('TC-57: TanA on L0 → Row B inputs appear in DOM', async ({ page }) => {
  await switchTab(page, 'panel');
  await expect(page.locator('input[data-key="L0B"][data-f="desc"]')).not.toBeAttached();
  await page.selectOption('select[data-key="L0"][data-f="type"]', 'TanA');
  await expect(page.locator('input[data-key="L0B"][data-f="desc"]')).toBeAttached();
  await expect(page.locator('input[data-key="L0B"][data-f="va"]')).toBeAttached();
});

// TC-58: change L0 from TanA to 1P → Row B inputs removed from DOM
test('TC-58: change L0 from TanA to 1P removes Row B inputs', async ({ page }) => {
  await switchTab(page, 'panel');
  await page.selectOption('select[data-key="L0"][data-f="type"]', 'TanA');
  await expect(page.locator('input[data-key="L0B"][data-f="desc"]')).toBeAttached();
  await page.selectOption('select[data-key="L0"][data-f="type"]', '1P');
  await expect(page.locator('input[data-key="L0B"][data-f="desc"]')).not.toBeAttached();
});

// ── Pre-populate (TC-59 through TC-61) ────────────────────────────

// TC-59: first three slots are standard circuits after pre-populate
test('TC-59: pre-populate assigns General Lighting, Small Appliance, Laundry to first slots', async ({ page }) => {
  await fillProjectBasics(page, { state: 'TX', sqft: '1000' });
  await calculate(page);
  await page.click('#btn-populate-panel');
  await expect(page.locator('#tab-panel')).toBeVisible();
  await expect(page.locator('input[data-key="L0"][data-f="desc"]')).toHaveValue('General Lighting');
  await expect(page.locator('input[data-key="R0"][data-f="desc"]')).toHaveValue('Small Appliance 1');
  await expect(page.locator('input[data-key="L1"][data-f="desc"]')).toHaveValue('Laundry');
});

// TC-60: 240V range load is assigned as 2P
// Assigns: L0=Lighting(1P), R0=SA(1P), L1=Laundry(1P), R1=Range(240V→2P)
test('TC-60: 240V range load assigned as 2P in panel slot R1', async ({ page }) => {
  await fillProjectBasics(page, { state: 'TX', sqft: '1000' });
  await fillRow(page, 'fixed', 'range', '12000', '1');
  await calculate(page);
  await page.click('#btn-populate-panel');
  await expect(page.locator('select[data-key="R1"][data-f="type"]')).toHaveValue('2P');
});

// TC-61: pre-populate with existing panel data — cancel aborts; accept re-populates
test('TC-61: confirm guard — cancel aborts; accept re-populates', async ({ page }) => {
  await fillProjectBasics(page, { state: 'TX', sqft: '1000' });
  await calculate(page);

  // First pre-populate — no guard (panel is empty)
  await page.click('#btn-populate-panel');
  await expect(page.locator('input[data-key="L0"][data-f="desc"]')).toHaveValue('General Lighting');

  // Go back to report; click pre-populate again — panel has data now, so guard fires
  await page.click('.tab-btn[data-tab="report"]');

  // Cancel: should abort and stay on report tab
  page.once('dialog', d => d.dismiss());
  await page.click('#btn-populate-panel');
  await expect(page.locator('#tab-report')).toBeVisible();

  // Accept: should re-populate and switch to panel tab
  page.once('dialog', d => d.accept());
  await page.click('#btn-populate-panel');
  await expect(page.locator('#tab-panel')).toBeVisible();
  await expect(page.locator('input[data-key="L0"][data-f="desc"]')).toHaveValue('General Lighting');
});

// ── Summary bar (TC-62) ────────────────────────────────────────────

// TC-62: entering VA in a slot updates summary bar total
test('TC-62: entering VA in a slot updates summary bar Total Load', async ({ page }) => {
  await switchTab(page, 'panel');
  await page.fill('input[data-key="L0"][data-f="va"]', '3000');
  const totalValue = page.locator('#panel-summary .ps-stat-value').first();
  await expect(totalValue).toHaveText('3,000');
});

// ── Slot count change (TC-63) ──────────────────────────────────────

// TC-63: changing Physical Slots to 30 re-renders 15 row pairs and clears data
test('TC-63: changing Physical Slots to 30 gives 15 row pairs and clears data', async ({ page }) => {
  await switchTab(page, 'panel');
  await page.fill('input[data-key="L0"][data-f="desc"]', 'Test Circuit');
  await page.selectOption('#panel-slots', '30');
  // 30 slots ÷ 2 = 15 row pairs, all 1P → 15 <tr> elements in tbody
  await expect(page.locator('#ps-tbody tr')).toHaveCount(15);
  // Slot data cleared
  await expect(page.locator('input[data-key="L0"][data-f="desc"]')).toHaveValue('');
});
