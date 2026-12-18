// Exercise the built site with fictional data. Each size gets an empty, temporary profile.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const channel = process.env.RYTMO_BROWSER || (process.platform === 'win32' ? 'msedge' : 'chrome');
const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } });
const url = server.resolvedUrls.local[0];
let browser;

function click(page, name) {
  return page.getByRole('button', { name, exact: true }).first().click();
}

function checkGoal(page, total) {
  return page.locator('.hero-goal').filter({ hasText: total }).waitFor();
}

async function save(page, minutes) {
  await page.locator('#duration').fill(String(minutes));
  await click(page, 'Save activity');
  await page.locator('.sheet').waitFor({ state: 'detached' });
}

async function checkOverview(page, phone) {
  await click(page, 'Take a quick tour');
  for (let step = 1; step < 5; step++) await click(page, 'Next');
  await click(page, 'Finish');
  await click(page, 'Explore demo');
  await checkGoal(page, '130 of 150');
  assert.equal(await page.locator('.day-button').count(), phone ? 7 : 14);
  if (phone) await click(page, 'Next view');
  await page.locator('.mix-row').first().click();
  await page.locator('.activity-mix .breakdown').waitFor();
  if (phone) await click(page, 'Previous view');
  await click(page, 'Start a session');
  await click(page, 'Start timer');
  await click(page, 'Review and log');
  await page.getByRole('alertdialog').waitFor();
  await click(page, 'Keep paused');
  await click(page, 'Reset');
  await click(page, 'Exit demo');
  await checkGoal(page, '0 of 150');
}

async function checkHistory(page, history) {
  await click(page, 'Log an activity');
  for (const value of ['', '-1', '1', '2.5', '601']) {
    await page.locator('#duration').fill(value);
    await click(page, 'Save activity');
    await page.locator('.sheet .error').first().waitFor();
  }
  await save(page, 149);
  await page.reload();
  await checkGoal(page, '149 of 150');
  assert.match(
    await page.locator('.alert-line').last().innerText(),
    /1 minute left.*at least 2 minutes/,
  );
  await click(page, history);
  await page.locator('.filters select').selectOption('Running');
  await page.locator('.history-add').click();
  await save(page, 6);
  assert.equal(await page.locator('.history-item').count(), 0);
  await click(page, 'Show activity');
  await page.locator('.history-item:focus').waitFor();
  assert.match(await page.locator('.history-item:focus').innerText(), /6 min/);
  await click(page, 'Edit');
  await page.locator('#duration').fill('23');
  await click(page, 'Save changes');
  await page.locator('.sheet').waitFor({ state: 'detached' });
  await click(page, 'Overview');
  await checkGoal(page, '172 of 150');
}

async function checkTabs(page, history) {
  // Leave the goal editor open while deleting the latest walk in the original tab.
  const other = await page.context().newPage();
  await other.goto(url);
  await checkGoal(other, '172 of 150');
  await click(other, 'Edit weekly goal');
  await other.locator('.goal-form input').fill('300');
  await click(page, history);
  await click(page, 'Delete');
  await checkGoal(other, '149 of 150');
  await click(other, 'Save weekly goal');
  await click(page, 'Overview');
  await checkGoal(page, '149 of 300');
  await page.reload();
  await checkGoal(page, '149 of 300');

  await Promise.all([click(page, 'Log an activity'), click(other, 'Log an activity')]);
  await Promise.all([save(page, 21), save(other, 34)]);
  await checkGoal(page, '204 of 300');
  await checkGoal(other, '204 of 300');
}

async function run(width, height) {
  const phone = width < 800;
  const history = phone ? 'Log' : 'Activity log';
  const context = await browser.newContext({
    viewport: { width, height },
    hasTouch: phone,
    timezoneId: 'Asia/Kolkata',
    reducedMotion: 'reduce',
  });
  context.setDefaultTimeout(6000);
  const errors = [];
  context.on('weberror', (event) => errors.push(event.error().message));
  context.on('response', (response) => {
    if (!response.ok() && response.status() >= 400) errors.push(response.url());
  });
  try {
    const page = await context.newPage();
    await page.goto(url);
    await checkOverview(page, phone);
    await checkHistory(page, history);
    await checkTabs(page, history);
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
    assert.deepEqual(errors, []);
    console.log(`Passed ${width} x ${height} on ${channel}`);
  } finally {
    await context.close();
  }
}

try {
  browser = await chromium.launch({ channel });
  await run(1366, 768);
  await run(360, 800);
} finally {
  await browser?.close();
  await server.close();
}
