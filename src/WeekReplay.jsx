export function calendarGap(start, end) {
  const utcDay = key => {
    const [year, month, day] = key.split('-').map(Number);
    return Date.UTC(year, month - 1, day) / 86400000;
  };
  return utcDay(end) - utcDay(start);
}

export function ComebackChain({chain, activities, end, onAddDay}) {
  const [selected, select] = useState(null);
  const datesLogged = [...new Set(activities.map(a => a.date))].sort();
  const gaps = new Map();
  datesLogged.slice(1).forEach((date, i) => {
    const quietDays = calendarGap(datesLogged[i], date) - 1;
    if (quietDays >= 3) gaps.set(date, quietDays);
  });
  const detail = chain.find(day => day.date === selected);
  const entries = activities.filter(entry => entry.date === selected);
  const hasMarker = chain.some(day => gaps.has(day.date));
  return <>
    <div className="chain-grid">{chain.map(day => {
      const date = new Date(day.date + 'T12:00:00');
      const marker = gaps.has(day.date);
      const intensity = day.minutes >= 60 ? 4 : day.minutes >= 45 ? 3 : day.minutes >= 25 ? 2 : 1;
      const circle = <i className={day.minutes ? 'active intensity-' + intensity : ''} data-today={day.date === end}/>;
      return <div className="chain-day" key={day.date}>
        <b>{date.toLocaleDateString('en', {weekday:'short'}).slice(0,2).toUpperCase()}</b>
        <button type="button" className={'day-button' + (marker ? ' comeback' : '')}
          aria-label={(marker ? 'Comeback on ' : '') + date.toDateString() + ', ' + day.minutes + ' minutes'}
          aria-expanded={selected === day.date} onClick={() => select(selected === day.date ? null : day.date)}>{circle}</button>
      </div>;
    })}</div>
    <p>Select a day to see its log. {hasMarker && 'A split ring marks a comeback.'}</p>
    {detail && <section key={selected} className="day-log" aria-label="Selected day">
      <div className="day-log-heading">
        <h3>{new Date(selected + 'T12:00:00').toLocaleDateString('en', {weekday:'long', month:'short', day:'numeric'})}</h3>
        <strong>{detail.minutes} min</strong>
      </div>
      {gaps.has(selected) && <p>First session after {gaps.get(selected)} quiet days.</p>}
      {entries.length ? <ul>{entries.map(entry =>
        <li key={entry.id || entry.category}><div><b>{entry.category}</b>{entry.note && <small>{entry.note}</small>}</div><span>{entry.duration} min</span></li>
      )}</ul> : <p>No activity logged for this day.</p>}
      {onAddDay && <button type="button" className="secondary" onClick={() => onAddDay(selected)}>Log activity for this day</button>}
    </section>}
  </>;
}
