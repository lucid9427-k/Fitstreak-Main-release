import React, { useEffect, useMemo, useRef, useState } from 'react';
import { distanceActivities, pace } from './pace.js';
import { milestones } from './milestones.js';

export function Achievements({ badges, records }) {
  return (
    <div className="achievements">
      <article className="panel records-panel">
        <h2>Personal records</h2>
        <p className="muted">
          Best pace for walks, runs and swims. Cycling and field or court sports use your average speed
          during the session.
        </p>
        <div className="record-rail">
          {distanceActivities
            .slice()
            .sort((a, b) => Number(records.has(b)) - Number(records.has(a)))
            .map((name) => {
              const best = records.get(name);
              return (
                <div className="record" key={name}>
                  <b>{name}</b>
                  {best && <small className="record-tag">Personal best</small>}
                  {best ? (
                    <div>
                      <strong>{pace(best)}</strong>
                      <small>
                        {best.distance} km · {best.date}
                      </small>
                    </div>
                  ) : (
                    <span className="muted">No record yet</span>
                  )}
                </div>
              );
            })}
        </div>
      </article>
      {badges}
    </div>
  );
}

function fraction(badge) {
  return badge.earned ? 1 : badge.target ? Math.min(1, badge.current / badge.target) : 0;
}

function progressText(badge) {
  if (badge.title === 'Comeback')
    return badge.earned ? 'Welcome back!' : 'Earned automatically when you return.';
  if (!badge.target)
    return badge.earned ? 'Personal best unlocked' : 'Set a baseline, then improve by at least 5%.';
  const value = badge.earned ? badge.current : Math.max(0, badge.target - badge.current);
  const unit =
    value === 1 && badge.unit === 'days'
      ? 'day'
      : value !== 1 && badge.unit === 'session'
        ? 'sessions'
        : badge.unit;
  return (
    value.toLocaleString('en-US', { maximumFractionDigits: 6 }) +
    ' ' +
    unit +
    (badge.earned
      ? badge.group
        ? ' logged'
        : badge.target === 1
          ? ' logged'
          : ' in your best 7 days'
      : ' to go')
  );
}

function Medal({ earned, tier = 'Gold' }) {
  const id = React.useId();
  return (
    <svg
      className="medal"
      data-tier={earned ? tier : undefined}
      viewBox="0 0 40 44"
      width="38"
      height="42"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x2="1" y2="1">
          <stop stopColor="currentColor" />
          <stop offset=".38" stopColor="var(--shine)" />
          <stop offset=".58" stopColor="currentColor" />
          <stop offset="1" stopColor="var(--metal-shadow,currentColor)" />
        </linearGradient>
      </defs>
      <path d="M6 2h10l10 15-8 5zM34 2H24L14 17l8 5z" fill="currentColor" opacity=".55" />
      <circle
        cx="20"
        cy="26"
        r="15"
        fill={earned ? 'url(#' + id + ')' : 'var(--surface)'}
        stroke="currentColor"
        strokeWidth="2"
      />
      <circle cx="20" cy="26" r="12" fill="currentColor" opacity=".16" />
      <path
        d="m20 17 2.6 5.5 6 .9-4.3 4.2 1 6-5.3-2.8-5.3 2.8 1-6-4.3-4.2 6-.9z"
        fill={earned ? 'var(--medal-ink)' : 'currentColor'}
        opacity={earned ? 1 : 0.32}
      />
    </svg>
  );
}

function Badge({ badge }) {
  const [open, setOpen] = useState(false);
  return (
    <button
      className={'achievement-button ' + (badge.earned ? 'won' : 'pending')}
      aria-expanded={open}
      onClick={() => setOpen(!open)}
    >
      <Medal earned={badge.earned} tier={badge.tier} />
      <span>
        <b>{badge.title}</b>
        <small>
          {badge.tier} ·{' '}
          {badge.earned
            ? 'Earned ' +
              new Date(badge.date + 'T12:00:00').toLocaleDateString('en', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })
            : 'To earn'}
        </small>
      </span>
      <span className="badge-chevron" aria-hidden="true">
        ⌄
      </span>
      {!open && !badge.earned && badge.target > 0 && (
        <span className="award-meter">
          <i style={{ width: fraction(badge) * 100 + '%' }} />
        </span>
      )}
      {open && (
        <span className="badge-info">
          <span>{badge.detail}</span>
          <span className="award-meter">
            <i style={{ width: fraction(badge) * 100 + '%' }} />
          </span>
          <b>{progressText(badge)}</b>
        </span>
      )}
    </button>
  );
}

function Collection({ badges }) {
  const [filter, setFilter] = useState('All');
  const groups = new Map();
  for (const badge of badges) {
    if (filter !== 'All' && badge.earned !== (filter === 'Earned')) continue;
    const name = badge.group || 'Consistency';
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(badge);
  }
  return (
    <>
      <div className="badge-tabs" role="group" aria-label="Filter milestones">
        {['All', 'Earned', 'To earn'].map((name) => (
          <button key={name} aria-pressed={filter === name} onClick={() => setFilter(name)}>
            {name}
          </button>
        ))}
      </div>
      {!groups.size && (
        <p className="muted">
          {filter === 'Earned'
            ? 'Log your first activity to earn a medal.'
            : 'You’ve earned every available badge.'}
        </p>
      )}
      {[...groups].map(([name, items]) => (
        <section key={name} className="badge-group">
          <h4>{name}</h4>
          {name === 'Personal bests' && items[0].earned && (
            <p className="muted">
              Each badge marks a gain of at least 5% in average speed or single-lift weight for that
              activity.
            </p>
          )}
          <div className="badge-list">
            {items.map((b) => (
              <Badge key={b.key || b.title} badge={b} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

export function MilestonePanel({ activities, goal, popup }) {
  const badges = useMemo(() => milestones(activities, goal), [activities, goal]);
  const earned = badges.filter((b) => b.earned).length;
  const count = earned + ' of ' + badges.length + ' earned';
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);
  const next = badges.filter((b) => !b.earned && b.target).sort((a, b) => fraction(b) - fraction(a))[0];
  const cabinet = (
    <>
      <div className="cabinet">
        {['Bronze', 'Silver', 'Gold', 'Platinum', 'Legendary'].map((tier) => (
          <div key={tier}>
            <Medal earned tier={tier} />
            <b>{badges.filter((b) => b.tier === tier && b.earned).length}</b>
            <small>{tier}</small>
          </div>
        ))}
      </div>
      {next && (
        <div className="next-medal">
          <b>
            Up next · {next.title} · {Math.round(fraction(next) * 100)}%
          </b>
          <small>{progressText(next)}</small>
          <span className="award-meter">
            <i style={{ width: fraction(next) * 100 + '%' }} />
          </span>
        </div>
      )}
      <Collection badges={badges} />
    </>
  );
  if (!popup)
    return (
      <article className="panel milestone-panel">
        <div className="panel-head">
          <h2>Trophy cabinet</h2>
          <span className="muted">{count}</span>
        </div>
        {cabinet}
      </article>
    );

  return (
    <article className="panel milestone-panel">
      <h3>Milestones</h3>
      <button
        className="milestone-launch"
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
          dialog.current.showModal();
          dialog.current.scrollTop = 0;
        }}
      >
        <span className="award-ring">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="45" stroke="var(--border)" />
            <circle
              cx="50"
              cy="50"
              r="45"
              stroke="var(--accent)"
              pathLength="100"
              strokeDasharray={(earned / badges.length) * 100 + ' 100'}
            />
          </svg>
          <Medal earned={earned > 0} />
        </span>
        <b>{count}</b>
        {next && (
          <span className="muted">
            Up next · {next.title}
            <small>{progressText(next)}</small>
          </span>
        )}
        <span className="secondary">View milestones ↗</span>
      </button>
      <dialog
        ref={dialog}
        className="award-dialog"
        aria-labelledby="award-heading"
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current.close();
        }}
      >
        <div className="award-body">
          <div className="award-head">
            <div>
              <h2 id="award-heading">Trophy cabinet</h2>
              <span className="muted">{count}</span>
            </div>
            <button
              className="secondary"
              aria-label="Close milestones"
              onClick={() => dialog.current.close()}
            >
              ×
            </button>
          </div>
          {open && cabinet}
        </div>
      </dialog>
    </article>
  );
}

export function Celebration({ awards, onFinish }) {
  useEffect(() => {
    const timeout = setTimeout(() => onFinish(null), 2400);
    return () => clearTimeout(timeout);
  }, [awards, onFinish]);

  return (
    <div className="celebration" role="status" aria-atomic="true">
      <div className="celebration-banner">
        <Medal earned />
        <div>
          <strong>{awards[0]}</strong>
          <small>
            {awards.length > 1
              ? awards.slice(1).join(' • ')
              : awards[0] === 'Weekly goal reached!'
                ? 'You hit your target for the last 7 days.'
                : 'New milestone earned!'}
          </small>
        </div>
      </div>
    </div>
  );
}
