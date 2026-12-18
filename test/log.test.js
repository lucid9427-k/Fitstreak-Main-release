import test from 'node:test';
import assert from 'node:assert/strict';
import { createLog, demoLog, saveRecord } from '../src/log.js';

const walk = {
  id: 'one',
  category: 'Walking',
  date: '2026-12-18',
  duration: 23,
  energy: 3,
  note: '',
};
const add = (data) => saveRecord(data, walk);
const goal = (data) => ({ ...data, goal: 300 });
function tabs() {
  let raw = null;
  const storage = {
    get: () => raw,
    set: (_, value) => {
      raw = value;
      return true;
    },
  };
  const open = () => createLog(storage);
  return { storage, open };
}

test('a stale goal save cannot restore a deleted walk, even before the storage event', () => {
  const { open } = tabs();
  const first = open();
  first.update(add);
  const second = open();
  first.update((data) => ({ ...data, activities: [] }));
  second.update(goal);
  assert.deepEqual(open().snapshot().activities, []);
  assert.equal(open().snapshot().goal, 300);
});

test('adds from two tabs survive with the newest first', () => {
  const { open } = tabs();
  const first = open(),
    second = open();
  first.update(add);
  second.update((data) => saveRecord(data, { ...walk, id: 'two' }));
  assert.deepEqual(
    open()
      .snapshot()
      .activities.map((a) => a.id),
    ['two', 'one'],
  );
});

test('editing a changed or deleted entry cannot overwrite the other tab', () => {
  const { open } = tabs();
  const first = open();
  first.update(add);
  const second = open();
  const edit = (data) => saveRecord(data, { ...walk, duration: 42 }, walk);
  assert.equal(first.update(edit), true);
  assert.equal(second.update(edit), false);
  first.update((data) => ({ ...data, activities: [] }));
  assert.equal(second.update(edit), false);
  assert.deepEqual(open().snapshot().activities, []);
});

test('blocked writes stay in memory without overwriting later external changes', () => {
  const { open, storage } = tabs();
  const first = open(),
    second = open();
  const write = storage.set;
  storage.set = () => false;
  first.update(add);
  assert.equal(first.failed(), true);
  storage.set = write;
  second.update(goal);
  first.update((data) => ({ ...data, goal: 200 }));
  assert.equal(first.snapshot().activities.length, 1);
  assert.equal(open().snapshot().goal, 300);
});

test('demo and saved log remain independent', () => {
  const { open } = tabs();
  const saved = open();
  const demo = demoLog(saved.snapshot().theme, []);
  demo.update(add);
  saved.update(goal);
  assert.equal(demo.snapshot().goal, 150);
  assert.deepEqual(open().snapshot().activities, []);
});

test('a denied browser lock falls back to a fresh read before saving', async () => {
  const { storage, open } = tabs();
  const denied = {
    request: async () => {
      throw new DOMException('Blocked', 'SecurityError');
    },
  };
  const second = createLog(storage, denied);
  open().update(add);
  await second.update(goal);
  assert.equal(open().snapshot().goal, 300);
  assert.deepEqual(open().snapshot().activities, [walk]);
});
