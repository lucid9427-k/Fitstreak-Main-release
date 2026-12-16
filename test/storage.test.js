import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/storage.js';

test('demo changes never reach the saved log, timer or preferences', () => {
  const saved = new Map();
  const store = createStore(() => ({
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
  }));
  const keys = ['history', 'timer', 'theme', 'volume', 'layout'];
  for (const key of keys) store.set(key, 'original');
  store.useDemo(true);
  for (const key of keys) {
    assert.equal(store.get(key), null);
    store.set(key, 'practice');
    assert.equal(store.get(key), 'practice');
    assert.equal(saved.get(key), 'original');
  }
  store.useDemo(false);
  for (const key of keys) assert.equal(store.get(key), 'original');
  store.useDemo(true);
  assert.equal(store.get('history'), null);
});
test('demo works in memory even when browser storage is blocked', () => {
  const store = createStore(() => {
    throw new Error('blocked');
  });
  assert.equal(store.set('log', 'normal'), false);
  store.useDemo(true);
  assert.equal(store.set('log', 'sample'), true);
  assert.equal(store.get('log'), 'sample');
  store.useDemo(false);
  assert.equal(store.get('log'), null);
});
