import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTrail } from '../src/trail.js';

const today = '2026-12-15';
const session = (duration, date = today) => ({ date, duration });

test('empty history still draws 14 days with today at the summit', () => {
  const nodes = buildTrail([], 150, today);
  assert.equal(nodes.length, 14);
  assert.equal(nodes[0].date, '2026-12-02');
  assert.ok(nodes.slice(0, -1).every((n) => n.state === 'missed' && !n.stars));
  assert.equal(nodes.at(-1).state, 'today');
  assert.ok(nodes[0].position.y > nodes[13].position.y);
});

test('crossing local midnight moves the avatar and keeps the previous log', () => {
  const entries = [session(8)];
  const before = buildTrail(entries, 150, today);
  const after = buildTrail(entries, 150, '2026-12-16');
  assert.equal(before[13].minutes, 8);
  assert.equal(after[12].state, 'done');
  assert.equal(after[12].stars, 0);
  assert.equal(after[13].minutes, 0);
});

test('spring and autumn DST boundaries keep consecutive dates in New York', () => {
  const zone = process.env.TZ;
  try {
    process.env.TZ = 'America/New_York';
    for (const [end, days] of [
      ['2026-03-09', ['2026-03-07', '2026-03-08', '2026-03-09']],
      ['2026-11-02', ['2026-10-31', '2026-11-01', '2026-11-02']],
    ]) {
      const nodes = buildTrail([session(20, days[1])], 140, end);
      assert.deepEqual(
        nodes.slice(-3).map((n) => n.date),
        days,
      );
      assert.equal(nodes[12].minutes, 20);
    }
  } finally {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  }
});

test('same-day sessions add up and stars follow edits, deletes and goal changes', () => {
  const last = (rows, goal = 150) => buildTrail(rows, goal, today)[13];
  const rows = [session(12), session(10)];
  assert.equal(last(rows).target, 22);
  assert.equal(last(rows).stars, 1);
  rows[1] = session(21);
  assert.equal(last(rows).stars, 2);
  assert.equal(last(rows, 112).stars, 3);
  rows.pop();
  assert.equal(last(rows).stars, 0);
  assert.deepEqual(
    [21, 22, 32, 33, 43, 44].map((n) => last([session(n)]).stars),
    [0, 1, 1, 2, 2, 3],
  );
  assert.equal(last([session(31)], 147).stars, 1);
});

test('replay locks future days and hides their minutes', () => {
  const trail = buildTrail([session(45)], 150, '2026-12-14', today);
  assert.equal(trail[12].state, 'today');
  assert.equal(trail[13].state, 'locked');
  assert.equal(trail[13].minutes, 0);
});

test('three complete quiet days trigger a shortcut even across the trail boundary', () => {
  const rows = [session(15, '2026-11-28'), session(10, '2026-12-02'), session(12, '2026-12-05')];
  const trail = buildTrail(rows, 150, today);
  assert.equal(trail[0].comeback, 3);
  assert.equal(trail[3].comeback, 0);
});

test('day 15 drops only the oldest date from the view and keeps the log intact', () => {
  const history = buildTrail([], 150, today).map((day) => session(30, day.date));
  const next = buildTrail(history, 150, '2026-12-16');
  assert.equal(next[0].date, '2026-12-03');
  assert.equal(next.at(-1).date, '2026-12-16');
  assert.equal(next.at(-1).state, 'today');
  assert.equal(next.filter((day) => day.minutes === 30).length, 13);
  assert.equal(history.length, 14);
  assert.equal(history[0].date, '2026-12-02');
});
