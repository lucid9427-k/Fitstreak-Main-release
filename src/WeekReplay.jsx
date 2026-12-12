export function calendarGap(start, end) {
  const utcDay = key => {
    const [year, month, day] = key.split('-').map(Number);
    return Date.UTC(year, month - 1, day) / 86400000;
  };
  return utcDay(end) - utcDay(start);
}
