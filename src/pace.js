// Broad input checks for this demo, not individual training recommendations.
const speedLimits = { Walking: 18, Running: 30, Cycling: 30 };
export const distanceActivities = Object.keys(speedLimits);
export const liftingActivities = ['Strength', 'Weight training', 'Squats', 'Push-ups', 'Pull-ups', 'Plank'];
export const maxWeight = 400;

function decimal(value) {
  return /^(?:\d+\.?\d*|\.\d+)$/.test(String(value).trim());
}

export function hasWeight(entry) {
  return liftingActivities.includes(entry.category) && String(entry.weight ?? '').trim() !== '';
}

export function validWeight(value) {
  return decimal(value) && Number(value) > 0 && Number(value) <= maxWeight;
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
  if (!Number.isInteger(duration) || duration < 1 || duration > 600) return 'Check the duration in minutes.';
  const speed = Number(entry.distance) * 60 / duration;
  const limit = speedLimits[entry.category];
  if (speed > limit) {
    return `That averages ${speed.toFixed(1)} km/h. The ${entry.category.toLowerCase()} limit is ${limit} km/h. Check your distance, minutes or activity.`;
  }
  return '';
}

export function pace(entry) {
  if (entry.category === 'Cycling') return (entry.distance * 60 / entry.duration).toFixed(1) + ' km/h';
  const seconds = Math.round(entry.duration * 60 / entry.distance);
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') + ' min/km';
}

export function bestPaces(entries) {
  const best = new Map();
  for (const entry of entries) {
    if (!hasDistance(entry) || distanceError(entry)) continue;
    const previous = best.get(entry.category);
    if (!previous || entry.duration / entry.distance < previous.duration / previous.distance) {
      best.set(entry.category, entry);
    }
  }
  return best;
}
