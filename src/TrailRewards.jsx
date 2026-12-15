import React from 'react';

export function Stars({ count }) {
  return (
    <span className="trail-stars" aria-hidden="true">
      {[1, 2, 3].map((value) => (
        <svg key={value} viewBox="0 0 24 24" width="17" height="17">
          <path
            d="M12 2l3 6.3 7 1-5 4.9 1.2 7L12 18l-6.2 3.2L7 14.2l-5-5 7-1z"
            strokeLinejoin="round"
            strokeWidth="1.7"
            stroke={count >= value ? '#ffdf79' : '#8099b0'}
            fill={count >= value ? '#ffbd33' : 'none'}
          />
        </svg>
      ))}
    </span>
  );
}

export function Trophy() {
  return (
    <svg aria-hidden="true" width="30" height="30" viewBox="0 0 32 32">
      <g stroke="#653a1b" strokeWidth="2" strokeLinejoin="round">
        <path d="M9 8H3q0 10 10 10M23 8h6q0 10-10 10" fill="none" />
        <path d="M8 4h16q0 14-7 16v4l5 1v3H10v-3l5-1v-4Q8 18 8 4Z" fill="#ffa51e" />
        <path d="M12 7q0 6 2 8" stroke="#fff6ae" fill="none" />
      </g>
    </svg>
  );
}

export function GateProgress({ node, goal }) {
  if (!node.gate) return null;
  const { total, cleared } = node.gate;
  return (
    <div className="gate-progress">
      <Trophy />
      <div>
        <b>
          Weekly gate {node.number / 7}
          {cleared ? ' cleared' : ''}
        </b>
        <small>
          {total} of {goal} min · 7 days ending here
        </small>
        <div className="progress">
          <i style={{ width: Math.min(100, (total / goal) * 100) + '%' }} />
        </div>
      </div>
    </div>
  );
}
