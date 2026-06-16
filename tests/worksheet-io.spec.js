// @ts-check
const { test, expect } = require('@playwright/test');
const path = require('path');

const FIX = p => path.join(__dirname, 'fixtures', p);

test.beforeEach(async ({ page }) => {
  await page.goto('/nec-load-calc.html');
});

// TC-70: saved file download name matches {slug}-nec-load-calc.json
test('TC-70: save filename matches slug-nec-load-calc.json pattern', async ({ page }) => {
  await page.fill('#proj-name', 'Smith Residence');
  await page.selectOption('#proj-state', 'TX');
  await page.fill('#sqft', '2000');

  page.once('dialog', d => d.accept(d.defaultValue()));
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('#btn-save'),
  ]);
  expect(download.suggestedFilename()).toBe('smith_residence-nec-load-calc.json');
});

// TC-71: long project name → slug ≤ 30 chars
test('TC-71: slug capped at 30 characters', async ({ page }) => {
  await page.fill('#proj-name', 'A Very Long Project Name That Exceeds Thirty Characters Easily');
  await page.selectOption('#proj-state', 'TX');
  await page.fill('#sqft', '2000');

  page.once('dialog', d => d.accept(d.defaultValue()));
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('#btn-save'),
  ]);
  const name = download.suggestedFilename();
  const suffix = '-nec-load-calc.json';
  const slug = name.endsWith(suffix) ? name.slice(0, -suffix.length) : name;
  expect(slug.length).toBeLessThanOrEqual(30);
});

// TC-72: special chars in name become underscores
test('TC-72: "Smith & Jones / 2024" slug contains smith_jones_2024', async ({ page }) => {
  await page.fill('#proj-name', 'Smith & Jones / 2024');
  await page.selectOption('#proj-state', 'TX');
  await page.fill('#sqft', '2000');

  page.once('dialog', d => d.accept(d.defaultValue()));
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('#btn-save'),
  ]);
  expect(download.suggestedFilename()).toContain('smith_jones_2024');
});

// TC-73: save then load restores all project fields, qtys, custom rows
test('TC-73: full round-trip restores project fields, qty, and custom rows', async ({ page }) => {
  await page.fill('#proj-name', 'Round Trip Test');
  await page.selectOption('#proj-state', 'TX');
  await page.fill('#sqft', '2000');
  await page.locator('#fixed-list .load-grid-row[data-id="range"] .load-qty').fill('1');
  await page.click('#add-custom');
  await page.locator('#custom-list .load-grid-row').first().locator('.load-desc').fill('Test Custom Load');
  await page.locator('#custom-list .load-grid-row').first().locator('.load-va').fill('2000');

  page.once('dialog', d => d.accept(d.defaultValue()));
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('#btn-save'),
  ]);
  const filePath = await download.path();

  await page.goto('/nec-load-calc.html');
  await page.locator('#file-input').setInputFiles(filePath);

  await expect(page.locator('#proj-name')).toHaveValue('Round Trip Test');
  await expect(page.locator('#proj-state')).toHaveValue('TX');
  await expect(page.locator('#sqft')).toHaveValue('2000');
  await expect(page.locator('#fixed-list .load-grid-row[data-id="range"] .load-qty')).toHaveValue('1');
  await expect(page.locator('#custom-list .load-grid-row')).toHaveCount(1);
  await expect(page.locator('#custom-list .load-grid-row .load-desc')).toHaveValue('Test Custom Load');
});

// TC-74: load project-full.json → panel slots restored
test('TC-74: loading project-full.json restores panel slot types', async ({ page }) => {
  await page.locator('#file-input').setInputFiles(FIX('project-full.json'));
  await page.click('.tab-btn[data-tab="panel"]');

  await expect(page.locator('select[data-key="L0"]')).toHaveValue('1P');
  await expect(page.locator('select[data-key="L1"]')).toHaveValue('2P');
  await expect(page.locator('select[data-key="L2"]')).toBeDisabled(); // locked
  await expect(page.locator('select[data-key="L3"]')).toHaveValue('TanA');
  await expect(page.locator('select[data-key="R2"]')).toHaveValue('2P');
  await expect(page.locator('select[data-key="R3"]')).toBeDisabled(); // locked
});

// TC-75: load project-no-panel.json → panel unchanged
test('TC-75: worksheet without panel key leaves panel at defaults', async ({ page }) => {
  await page.locator('#file-input').setInputFiles(FIX('project-no-panel.json'));
  await page.click('.tab-btn[data-tab="panel"]');

  await expect(page.locator('select[data-key="L0"]')).toHaveValue('1P');
  await expect(page.locator('select[data-key="L1"]')).toHaveValue('1P');
  await expect(page.locator('select[data-key="R0"]')).toHaveValue('1P');
});

// TC-76a: wrong _app confirm → dismiss → no load
test('TC-76a: wrong _app confirm dismissed → form unchanged', async ({ page }) => {
  const dialogPromise = page.waitForEvent('dialog');
  await page.locator('#file-input').setInputFiles(FIX('project-bad-app.json'));
  const dialog = await dialogPromise;
  await dialog.dismiss();
  await expect(page.locator('#proj-name')).toHaveValue('');
});

// TC-76b: wrong _app confirm → accept → loads
test('TC-76b: wrong _app confirm accepted → data loaded', async ({ page }) => {
  const dialogPromise = page.waitForEvent('dialog');
  await page.locator('#file-input').setInputFiles(FIX('project-bad-app.json'));
  const dialog = await dialogPromise;
  await dialog.accept();
  await expect(page.locator('#proj-name')).toHaveValue('Wrong App Test');
});

// TC-77: invalid JSON → alert; form unchanged
test('TC-77: invalid JSON shows alert and leaves form unchanged', async ({ page }) => {
  const dialogPromise = page.waitForEvent('dialog');
  await page.locator('#file-input').setInputFiles(FIX('project-invalid.json'));
  const dialog = await dialogPromise;
  expect(dialog.message()).toContain('Invalid JSON');
  await dialog.dismiss();
  await expect(page.locator('#proj-name')).toHaveValue('');
});

// TC-78: qty=0 rows get .disabled-row after load
test('TC-78: qty=0 rows in loaded worksheet have .disabled-row class', async ({ page }) => {
  await page.locator('#file-input').setInputFiles(FIX('project-basic.json'));
  // project-basic.json has range qty=0 → disabled-row
  await expect(page.locator('#fixed-list .load-grid-row[data-id="range"]')).toHaveClass(/disabled-row/);
  // dryer qty=0 → also disabled
  await expect(page.locator('#fixed-list .load-grid-row[data-id="dryer"]')).toHaveClass(/disabled-row/);
});

// TC-79: state field triggers CM.detect() on load, but saved codeEdition override is preserved
// NY auto-detects to NY2020; fixture has codeEdition=NEC2023 (manual override) — must survive import
test('TC-79: saved codeEdition override preserved after CM.detect() on load', async ({ page }) => {
  await page.locator('#file-input').setInputFiles(FIX('project-code-override.json'));
  await expect(page.locator('#proj-state')).toHaveValue('NY');
  await expect(page.locator('#code-select')).toHaveValue('NEC2023');
});

// TC-81: loading worksheet with panel data shows panel project header
test('TC-81: panel project header visible after loading worksheet with panel data', async ({ page }) => {
  await page.locator('#file-input').setInputFiles(FIX('project-full.json'));
  await page.click('.tab-btn[data-tab="panel"]');
  await expect(page.locator('#panel-project-header')).toBeVisible();
  await expect(page.locator('#pph-title')).toHaveText('Full Test Project');
});

// TC-80: empty project name → slug is "project"
test('TC-80: empty project name produces "project" slug in filename', async ({ page }) => {
  await page.selectOption('#proj-state', 'TX');
  await page.fill('#sqft', '2000');
  // leave proj-name empty

  page.once('dialog', d => d.accept(d.defaultValue()));
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('#btn-save'),
  ]);
  expect(download.suggestedFilename()).toBe('project-nec-load-calc.json');
});
