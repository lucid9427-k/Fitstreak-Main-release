import React from 'react';
import { EnergyDots } from './ActivityControls.jsx';
import { ActivityIcon, CATEGORIES } from './ActivityPicker.jsx';
import { distanceError, hasDistance, hasWeight, pace, usesPace, validWeight } from './pace.js';
import { filteredHistory } from './activity.js';
import { shiftKey } from './week.js';

export const emptyFilters = { category: 'All', query: '', from: '', to: '' };

// Only the history list is filtered. Records and dashboard totals still use the full log.
export function ActivityHistory({
  activities,
  day,
  filters,
  setFilters,
  records,
  recent,
  onAdd,
  onEdit,
  onDelete,
}) {
  const { category, query, from, to } = filters;
  const filtered = filteredHistory(activities, filters);
  return (
    <section className="panel">
      <button className="primary history-add" onClick={onAdd}>
        ＋ Add activity
      </button>
      <div className="panel-head">
        <span className="muted">
          {filtered.length} {filtered.length === 1 ? 'entry' : 'entries'}
        </span>
      </div>
      <div className="filters">
        <input
          aria-label="Search activity or note"
          placeholder="Search activity or note"
          value={query}
          onChange={(e) => setFilters({ ...filters, query: e.target.value })}
        />
        <select
          aria-label="Filter by activity"
          value={category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value })}
        >
          <option>All</option>
          {CATEGORIES.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <label>
          From
          <input
            type="date"
            value={from}
            onChange={(e) => setFilters({ ...filters, from: e.target.value })}
          />
        </label>
        <label>
          To
          <input
            type="date"
            value={to}
            onChange={(e) => setFilters({ ...filters, to: e.target.value })}
          />
        </label>
        <button className="secondary" onClick={() => setFilters(emptyFilters)}>
          Clear filters
        </button>
      </div>
      {from && to && from > to && (
        <p className="error">The start date cannot be later than the end date.</p>
      )}
      <p className="muted">
        Filtered total: {filtered.reduce((sum, a) => sum + a.duration, 0)} minutes
      </p>
      <div className="chips filter-shortcuts" aria-label="Quick filters">
        {[...new Set(['All', ...recent, ...(category === 'All' ? [] : [category])])].map((name) => (
          <button
            key={name}
            aria-pressed={category === name}
            onClick={() => setFilters({ ...filters, category: name })}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="history-list">
        {filtered.map((a, i) => (
          <React.Fragment key={a.id}>
            {a.date !== filtered[i - 1]?.date && (
              <h3 className="date-heading">
                {a.date === day
                  ? 'Today'
                  : a.date === shiftKey(day, -1)
                    ? 'Yesterday'
                    : new Date(a.date + 'T12:00:00').toLocaleDateString('en', {
                        dateStyle: 'medium',
                      })}
              </h3>
            )}
            <article className="history-item" id={'activity-' + a.id} tabIndex={-1}>
              <div className="activity-icon">
                <ActivityIcon name={a.category} />
              </div>
              <div className="activity-info">
                <b>{a.category}</b>
                {hasWeight(a) && (
                  <span>
                    External weight · {a.weight} kg
                    {!validWeight(a.weight, a.category) && ' (check weight)'}
                  </span>
                )}
                {hasDistance(a) && (
                  <span>
                    {a.distance} km · {distanceError(a) ? 'Check distance or duration' : pace(a)}
                    {records.get(a.category)?.id === a.id && (
                      <strong className="pace-pr">
                        {usesPace(a.category) ? 'Best pace' : 'Best speed'}
                      </strong>
                    )}
                  </span>
                )}
                <span>
                  {a.date} · {a.duration} min · <EnergyDots value={a.energy} />
                  {a.note && ` · ${a.note}`}
                </span>
              </div>
              <button className="secondary" onClick={() => onEdit(a)}>
                Edit
              </button>
              <button className="quiet danger" onClick={() => onDelete(a.id)}>
                Delete
              </button>
            </article>
          </React.Fragment>
        ))}
        {!filtered.length && activities.length > 0 && (
          <p className="muted">No matching activities. Change or clear the filters.</p>
        )}
        {!activities.length && (
          <div className="empty">
            <span>✳</span>
            <h3>No activities yet</h3>
            <p>When you log movement, it will show up here.</p>
            <button className="primary" onClick={onAdd}>
              Log your first activity
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
