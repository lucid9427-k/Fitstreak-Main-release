import { distanceError, hasDistance, hasWeight, validWeight, pace } from './pace.js';

export function calendarGap(start, end) {
  const utcDay = key => {
    const [year, month, day] = key.split('-').map(Number);
    return Date.UTC(year, month - 1, day) / 86400000;
  };
  return utcDay(end) - utcDay(start);
}

const targets = {
  Swimming: [1, 5, 10, 50, 100],
  Cycling: [10, 50, 100, 500, 1000, 2500, 5000],
  Running: [5, 10, 50, 100, 500, 1000],
  Walking: [5, 25, 50, 100, 500, 1000],
};

function extraBadges(entries) {
  const km = Object.fromEntries(Object.keys(targets).map(name => [name,0]));
  const liftingDates = new Set();
  let liftingMinutes = 0;
  const best = new Map();
  const records = [];
  // New entries are prepended. Reverse before the stable date sort for same-day PRs.
  for (const entry of [...entries].reverse().sort((a,b)=>a.date.localeCompare(b.date))) {
    const {category, date, duration} = entry;
    const lift = hasWeight(entry);
    if (lift && !validWeight(entry.weight, category)) continue;
    if (category === 'Weight training' || lift) {
      liftingDates.add(date);
      liftingMinutes += Number(duration);
    }
    if (!lift) {
      if (!hasDistance(entry) || distanceError(entry)) continue;
      if (Object.hasOwn(km, category)) km[category] += Number(entry.distance);
    }
    // Higher is better for both speed and load. Compare unrounded values.
    const value = lift ? Number(entry.weight) : entry.distance / duration;
    const previous = best.get(category);
    if (previous && value <= previous) continue;
    best.set(category, value);
    if (!previous || value / previous + 1e-12 < 1.05) continue;
    records.push({
      key: 'pr-' + entry.id,
      title: category + ' PR · ' + (lift ? value + ' kg' : pace(entry)),
      detail: date + ' · ' + Math.round((value / previous - 1) * 100) + '% ' + (lift ? 'heavier' : 'faster'),
      earned: true,
    });
  }
  const badges = [];
  for (const [category, distances] of Object.entries(targets)) {
    const total = Math.round(km[category] * 1e6) / 1e6;
    for (const goal of distances) {
      badges.push({group:category, current:total, target:goal, unit:'km', title:category + ' · ' + goal.toLocaleString('en-US') + ' km',
        detail: total >= goal ? 'Lifetime distance reached' : Math.floor(total*100)/100 + ' of ' + goal + ' km logged',
        earned:total >= goal});
    }
  }
  for (const hours of [1, 5, 10, 25, 50, 100]) {
    badges.push({group:'Weight training', title:'Lifting · ' + hours + (hours===1?' hour':' hours'),
      current:liftingMinutes, target:hours*60, unit:'min', detail:liftingMinutes + ' minutes of weight training', earned:liftingMinutes >= hours*60});
  }
  for (const days of [7,30,100]) {
    badges.push({group:'Weight training', title:'Lifting · ' + days + ' days', detail:liftingDates.size + ' distinct training days logged',
      current:liftingDates.size, target:days, unit:'days', earned:liftingDates.size >= days});
  }
  if (!records.length) records.push({title:'Break a personal record', detail:'Beat your best average speed or single lift by 5% in the same activity.', earned:false});
  return [...records.reverse().map(record => ({...record,group:'Personal bests'})), ...badges];
}

export function milestones(entries, goal) {
  const totals = new Map();
  for (const entry of entries) {
    totals.set(entry.date, (totals.get(entry.date) || 0) + entry.duration);
  }
  const dates = [...totals.keys()].sort();
  let first = 0;
  let minutes = 0;
  let mostDays = 0;
  let mostMinutes = 0;
  for (const [index, date] of dates.entries()) {
    minutes += totals.get(date);
    while (calendarGap(dates[first], date) >= 7) {
      minutes -= totals.get(dates[first++]);
    }
    mostDays = Math.max(mostDays, index - first + 1);
    mostMinutes = Math.max(mostMinutes, minutes);
  }
  return [
    {title:'First move', current:entries.length, target:1, unit:'session', detail:'Log your first activity', earned:entries.length > 0},
    {title:'Three-day rhythm', current:mostDays, target:3, unit:'days', detail:'Move on 3 days in any 7-day period', earned:mostDays >= 3},
    {title:'Weekly goal', current:mostMinutes, target:goal, unit:'min', detail:'Log ' + goal + ' minutes in any 7-day period', earned:mostMinutes >= goal},
    ...extraBadges(entries),
  ];
}


// Compare only successful saves. The rolling goal can be reached again even
// when the historical weekly badge was earned in an earlier week.
export function newAwards(before, after, goal, oldMinutes, newMinutes) {
  const earned = entries => milestones(entries, goal).filter(b => b.earned);
  const key = badge => badge.key || badge.title;
  const existing = new Set(earned(before).map(key));
  const titles = earned(after).filter(b=>!existing.has(key(b))).map(b=>b.title);
  if (oldMinutes < goal && newMinutes >= goal) {
    return ['Weekly goal reached!', ...titles.filter(title=>title!=='Weekly goal')];
  }
  return titles;
}
