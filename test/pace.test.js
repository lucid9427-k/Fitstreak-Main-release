import test from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, durationChecks, hasDistance, longSession, validWeight, distanceError, bestPaces, pace } from '../src/pace.js';

for (const [category,limit] of [['Walking',9],['Running',20],['Cycling',70],['Swimming',10]]) {
  test(category + ' accepts its speed limit and rejects faster sessions', () => {
    // In half an hour, the maximum distance is half the speed limit. Test it and one metre beyond it.
    const entry = {category, duration:30, distance:limit/2};
    const fast = {...entry, distance:entry.distance+0.001};
    assert.equal(distanceError(entry),'');
    assert.ok(distanceError(fast).includes(limit+' km/h'));
    assert.equal(bestPaces([fast,entry]).get(category),entry);
    assert.equal(distanceError({...entry,distance:''}),'');
  });
}

for (const category of ['Cricket','Football','Basketball','Badminton','Tennis']) {
  test(category + ' uses time only, even for older logs with distance', () => {
    const entry = {category, duration:30, distance:20};
    assert.equal(hasDistance(entry),false);
    assert.equal(distanceError(entry),'');
    assert.equal(bestPaces([entry]).size,0);
  });
}

test('common walks and runs display minutes per kilometre', () => {
  const walk = {category:'Walking',duration:45,distance:4.5};
  assert.equal(pace(walk),'10:00 min/km');
  assert.match(distanceError({...walk,distance:45}),/60.0 km/);
  assert.equal(pace({category:'Running',duration:28,distance:5}),'5:36 min/km');
});

test('all 19 picker categories have duration checks', () => {
  assert.equal(CATEGORIES.length,19);
  assert.deepEqual(Object.keys(durationChecks).sort(),[...CATEGORIES].sort());
  for (const category of CATEGORIES) {
    const duration = durationChecks[category];
    assert.equal(longSession({category,duration}),false);
    assert.equal(longSession({category,duration:duration+1}),true);
  }
});

test('swimming uses 100 m splits and cycling uses average speed', () => {
  assert.equal(pace({category:'Swimming',duration:10,distance:0.5}),'2:00 min/100 m');
  assert.equal(pace({category:'Cycling',duration:90,distance:10.5}),'7.0 km/h');
});

for (const [category,limit] of Object.entries({
  Strength:400, 'Weight training':400, Squats:300, 'Push-ups':100, 'Pull-ups':100, Plank:50
})) {
  test(category + ' checks external weight', () => {
    assert.ok(validWeight(limit,category));
    assert.ok(validWeight('12.5',category));
    for(const value of [0, -1, limit+0.01, 'abc']) assert.equal(validWeight(value,category),false);
  });
}
