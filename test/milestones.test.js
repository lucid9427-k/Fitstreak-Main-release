import { test } from 'node:test';
import assert from 'node:assert/strict';
import { milestones, newAwards } from '../src/milestones.js';

const date = i => '2026-11-' + String(i+1).padStart(2,'0');
const badges = entries => milestones(entries,150).filter(b=>b.earned).map(b=>b.title);

test('cycling distance accumulates, excludes invalid speeds and responds to deletion', () => {
  const rides = Array.from({length:20},(_,id)=>({id,date:date(id),category:'Cycling',duration:600,distance:250}));
  for (const n of ['100','1,000','5,000']) assert.ok(badges(rides).includes('Cycling · '+n+' km'));
  rides[0].duration = 5;
  assert.ok(!badges(rides).includes('Cycling · 5,000 km'));
  assert.deepEqual(badges([]),[]);
});

test('training time adds up, but multiple lifts on a date count as one day', () => {
  const lifts = Array.from({length:30},(_,id)=>({id,date:date(id),category:'Weight training',duration:30}));
  assert.ok(badges(lifts.slice(0,2)).includes('Lifting · 1 hour'));
  assert.ok(badges(lifts).includes('Lifting · 30 days'));
  assert.ok(badges(lifts.slice(0,7)).includes('Lifting · 7 days'));
  lifts[1].date=lifts[0].date;
  assert.ok(!badges(lifts.slice(0,7)).includes('Lifting · 7 days'));
});

test('same-day PRs compare against the best valid prior entry within each activity', () => {
  const lifts = [100,105,106,401,112].map((weight,id)=>({id,weight,date:date(0),category:'Squats',duration:12}));
  const runs = [10,10.5,40].map((distance,id)=>({id:id+10,distance,date:date(0),category:'Running',duration:60}));
  const all = [...lifts,...runs].reverse();
  assert.deepEqual(badges(all).filter(t=>t.includes(' PR')),['Running PR · 5:43 min/km','Squats PR · 112 kg','Squats PR · 105 kg']);
});

test('weekly celebration fires on crossing the goal even with an older weekly badge', () => {
  const prior = [{id:1,date:date(0),category:'Yoga',duration:150}];
  const reached = [...prior,{id:2,date:date(19),category:'Yoga',duration:150}];
  assert.deepEqual(newAwards(prior,reached,150,0,150),['Weekly goal reached!','Comeback']);
  assert.deepEqual(newAwards(reached,reached,150,150,150),[]);
  assert.deepEqual(newAwards(reached,[...reached,{...reached[1],id:3}],150,150,300),[]);
});

test('one combined celebration for a new weekly goal and badges', () => {
  const log = [{id:1,date:date(0),category:'Cycling',duration:150,distance:12}];
  assert.deepEqual(newAwards([],log,150,0,150),['Weekly goal reached!','First move','Cycling · 10 km']);
  assert.deepEqual(newAwards([],log,200,0,150),['First move','Cycling · 10 km']);
});

test('swim distances accumulate and old excessive loads do not earn PRs',()=>{
  const log = [
    {id:4,date:date(3),category:'Plank',duration:3,weight:51},
    {id:3,date:date(2),category:'Plank',duration:3,weight:20},
    {id:2,date:date(1),category:'Swimming',duration:10,distance:0.5},
    {id:1,date:date(0),category:'Swimming',duration:11,distance:0.5},
  ];
  const earned = badges(log);
  assert.ok(earned.includes('Swimming · 1 km'));
  assert.ok(earned.includes('Swimming PR · 2:00 min/100 m'));
  assert.ok(!earned.some(title=>title.startsWith('Plank PR')));
});
