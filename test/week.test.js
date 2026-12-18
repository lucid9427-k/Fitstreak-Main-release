import test from 'node:test';
import assert from 'node:assert/strict';
import { weekEntries, getSmartAlerts, suggestedDuration } from '../src/week.js';

test('rolling week includes both boundaries and multiple sessions, excluding future and older dates', () => {
  const entries = ['2025-12-27', '2025-12-28', '2026-01-03', '2026-01-03', '2026-01-04'].map(
    (date, i) => ({ date, duration: 10 + i }),
  );
  const week = weekEntries(entries, '2026-01-03');
  assert.deepEqual(week, entries.slice(1, 4));
  assert.equal(
    week.reduce((sum, a) => sum + a.duration, 0),
    36,
  );
  assert.equal(new Set(week.map((a) => a.date)).size, 2);
});

test('calendar days across leap day and daylight saving changes', () => {
  for (const [first, last] of [
    ['2024-02-29', '2024-03-06'],
    ['2026-03-06', '2026-03-12'],
    ['2026-10-29', '2026-11-04'],
  ]) {
    assert.equal(weekEntries([{ date: first }], last).length, 1);
  }
});

test('inactivity responds to the latest log independently of the goal', () => {
  const alerts = (since) => getSmartAlerts({ activityCount: 1, since, minutes: 30, goal: 150 });
  assert.match(getSmartAlerts({ activityCount: 0, minutes: 0, goal: 150 })[0], /first activity/);
  assert.match(alerts(3)[0], /3 days/);
  assert.match(alerts(1)[0], /yesterday/);
  assert.match(alerts(0)[0], /today/);
  assert.equal(alerts(3)[1], '120 more minutes to your goal.');
  assert.equal(alerts(0)[1], alerts(3)[1]);
});

test('a one-minute gap explains the two-minute minimum and completion never suggests a deficit', () => {
  const goalAlert = (minutes) =>
    getSmartAlerts({ activityCount: 1, since: 0, minutes, goal: 150 })[1];
  assert.match(goalAlert(149), /1 minute left.*at least 2 minutes/);
  assert.equal(suggestedDuration(149, 150), 2);
  assert.equal(suggestedDuration(130, 150), 20);
  assert.equal(suggestedDuration(0, 150), 30);
  for (const n of [150, 155]) assert.match(goalAlert(n), /reached/);
});
