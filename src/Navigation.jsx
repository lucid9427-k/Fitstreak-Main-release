import React from 'react';

const destinations = [
  {
    label: 'Overview', page: 'Overview',
    icon: <><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M4 13h4l2-4 4 7 2-4h4"/></>,
  },
  {
    label: 'Activity log', page: 'History',
    icon: <><rect x="5" y="3" width="15" height="18" rx="2.5"/><path d="M8.5 3v18M12 8h5m-5 4h5m-5 4h3"/></>,
  },
  {
    label: 'Weekly goal', page: 'Goal & settings',
    icon: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/></>,
  },
  {
    label: 'Reminders', page: 'Reminders',
    icon: <path d="M5 10a7 7 0 0 1 14 0v4l2 3H3l2-3zM10 20q2 3 4 0"/>,
  },
  {
    label: 'Achievements', page: 'Achievements',
    icon: <><circle cx="12" cy="9" r="6"/><path d="m8 14-2 8 6-3 6 3-2-8"/></>,
  },
  {
    label: 'Appearance', page: 'Appearance',
    icon: <><path d="M20.7 13a9 9 0 1 0-9 8c2 0 2.8-1.4 2-2.8-.9-1.5-.2-3 1.9-3h2.1c1.6 0 2.7-.8 3-2.2Z"/>
      <g fill="currentColor" stroke="none"><circle cx="7.5" cy="10" r="1.3"/><circle cx="11.7" cy="6.8" r="1.3"/><circle cx="16.5" cy="9" r="1.3"/></g></>,
  },
];

export function Navigation({page, onNavigate}) {
  return <nav aria-label="Main navigation">
    {destinations.map(item => {
      const active = page === item.page;
      return <button key={item.page} type="button" className={active ? 'selected' : ''}
        aria-current={active ? 'page' : undefined} onClick={() => onNavigate(item.page)}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {item.icon}
        </svg>
        <span>{item.label}</span>
      </button>;
    })}
  </nav>;
}
