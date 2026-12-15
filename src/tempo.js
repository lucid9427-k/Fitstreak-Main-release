import {hasDistance,distanceError,pace} from './pace.js';

export function tempoHistory(entries,category) {
  const walking=category==='Walking';
  const valid=entries.filter(a=>a.category===category && hasDistance(a) && !distanceError(a))
    .sort((a,b)=>b.date.localeCompare(a.date));
  // Take up to ten recent sessions for this activity. Keep the walking demo separate from personal data.
  const personal=valid.filter(a=>!a.id.startsWith('sample-')).slice(0,10);
  const samples=valid.filter(a=>a.id.startsWith('sample-')).slice(0,10);
  const demo=walking && personal.length<5 && samples.length>=5;
  const sessions=demo?samples:personal;
  const count=sessions.length;
  // With fewer than five qualifying sessions, offer an adjustable starting beat.
  if(count<5) return {count,bpm:walking?110:150};
  const duration=sessions.reduce((sum,a)=>sum+Number(a.duration),0);
  const distance=sessions.reduce((sum,a)=>sum+Number(a.distance),0);
  // Starting tempos are adjustable estimates, not measured step cadence.
  // Total minutes divided by total kilometres gives longer distances their proper weight.
  const minutes=duration/distance;
  // A 30-minute, 5 km run averages 6 min/km, which maps to 160 BPM. At 5 min/km it becomes 168.
  // Walking uses a 120 BPM starting point at 10 min/km. Each formula limits the suggested range.
  const bpm=walking ? Math.max(80,Math.min(140,120+5*(10-minutes)))
    : Math.max(120,Math.min(190,160+8*(6-minutes)));
  return {count,demo,bpm:Math.round(bpm),average:pace({category,duration,distance})};
}
