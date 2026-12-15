import React from 'react';

const destinations = [
  {
    label: 'Overview',
    page: 'Overview',
    icon: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="3" />
        <path d="M4 13h4l2-4 4 7 2-4h4" />
      </>
    ),
  },
  {
    label: 'Activity log',
    page: 'History',
    icon: (
      <>
        <rect x="5" y="3" width="15" height="18" rx="2.5" />
        <path d="M8.5 3v18M12 8h5m-5 4h5m-5 4h3" />
      </>
    ),
  },
  {
    label: 'Achievements',
    page: 'Achievements',
    icon: (
      <>
        <circle cx="12" cy="9" r="6" />
        <path d="m8 14-2 8 6-3 6 3-2-8" />
      </>
    ),
  },
  {
    label: 'Settings',
    page: 'Settings',
    icon: (
      <>
        <path d="M3 7h4m4 0h10M3 17h10m4 0h4" />
        <circle cx="9" cy="7" r="2" />
        <circle cx="15" cy="17" r="2" />
      </>
    ),
  },
];

export function Navigation({ page, onNavigate }) {
  return (
    <nav aria-label="Main">
      {destinations.map((item) => (
        <button
          key={item.page}
          aria-current={page === item.page ? 'page' : undefined}
          onClick={() => onNavigate(item.page)}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {item.icon}
          </svg>
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}
