export const groups = {
  Movement: ['Walking', 'Running', 'Cycling', 'Swimming', 'Yoga', 'Dancing'],
  Strength: ['Strength', 'Weight training', 'Push-ups', 'Pull-ups', 'Squats', 'Plank'],
  Sports: ['Cricket', 'Football', 'Basketball', 'Badminton', 'Tennis', 'Sports', 'Other'],
};
export const CATEGORIES = Object.values(groups).flat();

// Input limits for this demo, not training targets. Distances are stored in km.
export const speedLimits = {
  Walking: 9, Running: 20, Cycling: 70, Swimming: 10,
  Cricket: 8, Football: 12, Basketball: 10, Badminton: 8, Tennis: 8,
};
export const weightLimits = {
  Strength: 400, 'Weight training': 400, Squats: 300,
  'Push-ups': 100, 'Pull-ups': 100, Plank: 50,
};
export const distanceActivities = Object.keys(speedLimits);
export const liftingActivities = Object.keys(weightLimits);
export const usesPace = category => ['Walking','Running','Swimming'].includes(category);

// A long session may be legitimate. Confirm these entries before saving.
export const durationChecks = {
  Walking: 240, Running: 180, Cycling: 300, Swimming: 120, Yoga: 120, Dancing: 180,
  Strength: 180, 'Weight training': 180, 'Push-ups': 60, 'Pull-ups': 60, Squats: 90, Plank: 30,
  Cricket: 480, Football: 150, Basketball: 120, Badminton: 120, Tennis: 180, Sports: 240, Other: 240,
};

export function longSession({category,duration}) {
  return Number(duration) > durationChecks[category];
}

export function distanceHint(category) {
  if (category === 'Swimming') return 'Enter kilometres, e.g. 0.5 for 500 metres. Exclude rest breaks.';
  if (groups.Sports.includes(category)) return 'Enter the distance you covered during play. Count time on the field or court, excluding breaks.';
  return 'Use the minutes spent moving, excluding breaks.';
}

function decimal(value) {
  return /^(?:\d+\.?\d*|\.\d+)$/.test(String(value).trim());
}

export function hasWeight(entry) {
  return liftingActivities.includes(entry.category) && String(entry.weight ?? '').trim() !== '';
}

export function validWeight(value, category) {
  return decimal(value) && Number(value) > 0 && Number(value) <= weightLimits[category];
}

export function hasDistance(entry) {
  return distanceActivities.includes(entry.category) && entry.distance != null && String(entry.distance).trim() !== '';
}

export function validDistance(value) {
  const distance = Number(value);
  return decimal(value) && distance >= 0.001 && distance <= 1000;
}

export function distanceError(entry) {
  if (!hasDistance(entry)) return '';
  if (!validDistance(entry.distance)) return 'Enter 0.001 to 1,000 km or leave the distance blank.';
  const duration = Number(entry.duration);
  if (!Number.isInteger(duration) || duration < 2 || duration > 600) return 'Check the duration in minutes.';
  const distance = Number(entry.distance);
  const limit = speedLimits[entry.category];
  // Convert minutes to hours before multiplying by km/h. At 9 km/h, 30 minutes allows 4.5 km.
  if (distance > limit * duration / 60) {
    const speed = distance * 60 / duration;
    const average = speed.toFixed(1) === limit.toFixed(1) ? `over ${limit}` : speed.toFixed(1);
    return `That works out to ${average} km/h. Rytmo accepts up to ${limit} km/h for ${entry.category.toLowerCase()}. Check the distance, duration or activity type.`;
  }
  return '';
}

export function pace(entry) {
  if (!usesPace(entry.category)) return (entry.distance * 60 / entry.duration).toFixed(1) + ' km/h';
  const swim = entry.category === 'Swimming';
  // There are ten 100 m lengths in a kilometre. Swimmers see time per length, runners and walkers per km.
  const seconds = Math.round(entry.duration * 60 / (entry.distance * (swim ? 10 : 1)));
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') + (swim ? ' min/100 m' : ' min/km');
}

export function bestPaces(entries) {
  const best = new Map();
  for (const entry of entries) {
    if (!hasDistance(entry) || distanceError(entry)) continue;
    const previous = best.get(entry.category);
    // A faster session takes fewer minutes per kilometre. Compare before rounding the display value.
    if (!previous || entry.duration / entry.distance < previous.duration / previous.distance) {
      best.set(entry.category, entry);
    }
  }
  return best;
}
