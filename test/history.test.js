import test from 'node:test';
import assert from 'node:assert/strict';
import { restoreActivities, goalPercent } from '../src/history.js';

test('goal completion agrees with the minutes remaining', () => {
  assert.equal(goalPercent(130,150),87);
  assert.equal(goalPercent(299,300),99);
  assert.equal(goalPercent(300,300),100);
  assert.equal(goalPercent(310,300),100);
});

test('restore real calendar days and count each entry once', () => {
  const a={id:'first',category:'Walking',duration:25,date:'2024-02-29',energy:4,note:'Walk'};
  assert.deepEqual(restoreActivities([null,a,a,{...a,id:'bad',date:'2025-02-29'},
    {...a,id:'negative',duration:-25}]),[a]);
});

test('malformed optional fields cannot break the activity log', () => {
  const a={id:'sample-1',date:'2026-12-01',category:'Running',duration:30};
  assert.deepEqual(restoreActivities([{...a,note:{},energy:9,distance:{}}]),[{...a,note:'',energy:3}]);
});
