// @ts-check
const { expect } = require('@playwright/test');

/**
 * Fill the project basics section on Tab 1.
 * @param {import('@playwright/test').Page} page
 * @param {{ state?: string, sqft?: string, saCircuits?: string, laundryCircuits?: string, method?: string, isExisting?: boolean }} opts
 */
async function fillProjectBasics(page, opts = {}) {
  if (opts.state) {
    await page.selectOption('#proj-state', opts.state);
  }
  if (opts.sqft) {
    await page.fill('#sqft', opts.sqft);
  }
  if (opts.saCircuits) {
    await page.selectOption('#sa-circuits', opts.saCircuits);
  }
  if (opts.laundryCircuits) {
    await page.selectOption('#laundry-circuits', opts.laundryCircuits);
  }
  if (opts.isExisting) {
    await page.click('input[name="new-existing"][value="existing"]');
  }
  if (opts.method) {
    await page.click(`input[name="calc-method"][value="${opts.method}"]`);
  }
}

/**
 * Click Calculate and wait for Report tab to become active.
 * @param {import('@playwright/test').Page} page
 */
async function calculate(page) {
  await page.click('#btn-calculate');
  await expect(page.locator('#tab-report')).toBeVisible();
}

/**
 * Read a data-* attribute value from a report element.
 * @param {import('@playwright/test').Page} page
 * @param {string} attr - e.g. 'total-calc', 'total-amps', 'rec-service'
 * @returns {Promise<string>}
 */
async function getReportValue(page, attr) {
  const el = page.locator(`[data-${attr}]`);
  return el.getAttribute(`data-${attr}`);
}

/**
 * Navigate to a specific tab by data-tab value.
 * @param {import('@playwright/test').Page} page
 * @param {'inputs'|'report'|'panel'} tab
 */
async function switchTab(page, tab) {
  await page.click(`.tab-btn[data-tab="${tab}"]`);
}

/**
 * Set VA and qty on a load row in a specific list.
 * @param {import('@playwright/test').Page} page
 * @param {'fixed'|'hvac'|'special'} section - list prefix
 * @param {string} rowId - data-id value of the row
 * @param {string|number} va - rated VA to fill
 * @param {string|number} qty - quantity to fill
 */
async function fillRow(page, section, rowId, va, qty) {
  const row = page.locator(`#${section}-list .load-grid-row[data-id="${rowId}"]`);
  if (va !== null && va !== undefined) await row.locator('.load-va').fill(String(va));
  if (qty !== null && qty !== undefined) await row.locator('.load-qty').fill(String(qty));
}

/**
 * Read the data-cv attribute from a report row's calcVA cell.
 * @param {import('@playwright/test').Page} page
 * @param {string} rowId - data-row-id in the report
 * @returns {Promise<number>}
 */
async function getRowCalcVA(page, rowId) {
  return parseInt(await page.locator(`[data-row-id="${rowId}"] [data-cv]`).getAttribute('data-cv'));
}

/**
 * Click Calculate and capture the resulting alert message.
 * Dismisses the dialog so the page isn't blocked.
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<string>} the alert message text
 */
async function calculateExpectAlert(page) {
  let msg = '';
  page.once('dialog', async d => { msg = d.message(); await d.dismiss(); });
  await page.click('#btn-calculate');
  return msg;
}

module.exports = { fillProjectBasics, calculate, getReportValue, switchTab, fillRow, getRowCalcVA, calculateExpectAlert };
