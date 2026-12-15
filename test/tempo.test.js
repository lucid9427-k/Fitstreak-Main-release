import test from 'node:test';
import assert from 'node:assert/strict';
import {tempoHistory} from '../src/tempo.js';

// Give the demo and personal walks different paces so the test catches accidental mixing.
const walks=Array.from({length:6},(_,i)=>({id:'sample-'+i,date:'2026-12-01',category:'Walking',distance:3,duration:30}));
const own=walks.map((a,i)=>({...a,id:'own-'+i,duration:36}));

test('sample walks give a separate walking demo',()=>{
  assert.deepEqual(tempoHistory([...walks,...own.slice(0,4)],'Walking'),
    {demo:true,count:6,bpm:120,average:'10:00 min/km'});
  assert.equal(tempoHistory(walks,'Running').count,0);
  assert.equal(tempoHistory(walks.slice(0,4),'Walking').bpm,110);
});

test('five personal walks take priority over all samples',()=>{
  assert.deepEqual(tempoHistory([...walks,...own.slice(0,5)],'Walking'),
    {demo:false,count:5,bpm:110,average:'12:00 min/km'});
});
