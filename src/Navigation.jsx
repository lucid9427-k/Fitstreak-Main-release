import React from 'react';

const destinations = [
  {
    label: 'Overview',
    page: 'Overview',
    icon: <path d="M3 10 12 3l9 7v11h-6v-7H9v7H3z" />,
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
        <path d="M6 3h12v6a6 6 0 0 1-12 0zM6 5H2q0 7 5 7m11-7h4q0 7-5 7M12 15v5M7 21h10" />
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
          data-page={item.page}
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
          <span className="nav-long">{item.label}</span>
          <span className="nav-short">
            {item.page === 'History' ? 'Log' : item.page === 'Achievements' ? 'Trophies' : item.label}
          </span>
        </button>
      ))}
    </nav>
  );
}
