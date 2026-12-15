import React from 'react';

// Both views open the same dated log and the same activity editor.
export function DayLog({ detail, entries, quietDays, onAddDay }) {
  const selected = detail.date;
  return (
    <section key={selected} className="day-log" aria-label="Selected day">
      <div className="day-log-heading">
        <h3>
          {new Date(selected + 'T12:00:00').toLocaleDateString('en', {
            weekday: 'long',
            month: 'short',
            day: 'numeric',
          })}
        </h3>
        <strong>{detail.minutes} min</strong>
      </div>
      {quietDays > 0 && <p>First session after {quietDays} quiet days.</p>}
      {entries.length ? (
        <ul>
          {entries.map((entry) => (
            <li key={entry.id || entry.category}>
              <div>
                <b>{entry.category}</b>
                {entry.note && <small>{entry.note}</small>}
              </div>
              <span>{entry.duration} min</span>
            </li>
          ))}
        </ul>
      ) : (
        <p>No activity logged for this day.</p>
      )}
      {onAddDay && (
        <button type="button" className="secondary" onClick={() => onAddDay(selected)}>
          Log activity for this day
        </button>
      )}
    </section>
  );
}
