import {hasDistance,distanceError,pace} from './pace.js';

export function tempoHistory(entries,category) {
  const walking=category==='Walking';
  const valid=entries.filter(a=>a.category===category && hasDistance(a) && !distanceError(a))
    .sort((a,b)=>b.date.localeCompare(a.date));
  const personal=valid.filter(a=>!a.id.startsWith('sample-')).slice(0,10);
  const samples=valid.filter(a=>a.id.startsWith('sample-')).slice(0,10);
  const demo=walking && personal.length<5 && samples.length>=5;
  const sessions=demo?samples:personal;
  const count=sessions.length;
  if(count<5) return {count,bpm:walking?110:150};
  const duration=sessions.reduce((sum,a)=>sum+Number(a.duration),0);
  const distance=sessions.reduce((sum,a)=>sum+Number(a.distance),0);
  // Starting tempos are adjustable estimates, not measured step cadence.
  const minutes=duration/distance;
  const bpm=walking ? Math.max(80,Math.min(140,120+5*(10-minutes)))
    : Math.max(120,Math.min(190,160+8*(6-minutes)));
  return {count,demo,bpm:Math.round(bpm),average:pace({category,duration,distance})};
}
