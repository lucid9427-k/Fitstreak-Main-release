import test from 'node:test';
import assert from 'node:assert/strict';
import { validateActivity, filteredHistory, matchesFilters } from '../src/activity.js';

const today = '2026-12-18';
const walk = { category: 'Walking', date: today, duration: '30', energy: 4, note: 'River loop' };
const all = { category: 'All', from: '', to: '', query: '' };

test('manual and timed saves reject invalid dates, durations, energy, categories and notes', () => {
  for (const [field, values] of Object.entries({
    date: ['', '2026-12-19', '2026-02-29', '10000-01-01'],
    duration: ['', '-1', '1', '2.5', '601', '2e2'],
    energy: [0, 6, 1.5],
    category: ['', 'unknown'],
    note: ['a'.repeat(201)],
    distance: ['45'],
  })) {
    for (const value of values)
      assert.ok(validateActivity({ ...walk, [field]: value }, today)[field], field);
  }
  assert.ok(validateActivity({ ...walk, category: 'Strength', weight: 401 }, today).weight);
  for (const duration of ['2', '600']) {
    assert.deepEqual(validateActivity({ ...walk, duration, note: 'x'.repeat(200) }, today), {});
  }
});

test('combine activity, inclusive dates and case-insensitive search without changing history', () => {
  const older = { ...walk, date: '2026-12-12' };
  const run = { ...walk, category: 'Running' };
  const entries = [older, run, walk];
  assert.deepEqual(filteredHistory(entries, all), [run, walk, older]);
  assert.deepEqual(
    filteredHistory(entries, {
      category: 'Walking',
      from: older.date,
      to: today,
      query: ' RIVER ',
    }),
    [walk, older],
  );
  assert.deepEqual(filteredHistory(entries, { ...all, from: today, to: today, query: 'walk' }), [
    walk,
  ]);
  assert.deepEqual(entries, [older, run, walk]);
});

test('hidden confirmation uses the same criteria as history for each filter', () => {
  for (const filter of [
    { category: 'Running' },
    { query: 'lake' },
    { from: '2026-12-19' },
    { to: '2026-12-17' },
  ]) {
    const filters = { ...all, ...filter };
    assert.equal(matchesFilters(walk, filters), false);
    assert.deepEqual(filteredHistory([walk], filters), []);
  }
  assert.equal(matchesFilters(walk, all), true);
});
