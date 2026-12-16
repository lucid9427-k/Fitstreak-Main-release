import React from 'react';

// A local illustration. Each ridge and its tree line sit behind the route.
function Pine({ x, y, size }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M-2 0v-16h4V0zM0-64l-11 25h5l-11 18h7l-11 13h42L10-21h7L6-39h5z" />
    </g>
  );
}

export function TrailScene({ panoramic = false }) {
  return (
    <svg aria-hidden="true" className="trail-scene" viewBox="0 0 500 1750" preserveAspectRatio="none">
      {(panoramic ? [34, 94, 154, 198, 280, 126] : [34, 95, 154, 288, 470, 205, 321, 430]).map(
        (x, i) => (
          <path
            key={x}
            transform={`translate(${x} ${panoramic ? 48 + ((i * 43) % 23) : 16 + ((i * 47) % 76)})`}
            fill="var(--shine)"
            d="M0-5 1-1 4 0 1 1 0 5-1 1-4 0-1-1Z"
          />
        ),
      )}
      <path
        fill="var(--far)"
        d="M0 149 62 83 103 116 156 68 255 157 308 96 352 134 438 62 500 135V295H0Z"
      />
      <path
        fill="var(--snow)"
        d="M30 117 62 83 94 109 72 101 61 114 58 102ZM114 106 156 68 204 111 169 96 156 111 145 94ZM403 92 438 62 472 102 443 88 438 97 431 86Z"
      />
      <path fill="var(--ridge)" d="M0 99 145 177 253 129 329 168 500 103V340H0Z" />
      <path fill="var(--land)" d="M0 208Q165 108 306 166T500 169V1750H0Z" />
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i} transform={`translate(0 ${205 + i * 206})`}>
          <path
            d="M-10 54Q70 0 235 61T530 32"
            fill="none"
            stroke="var(--canopy)"
            opacity=".29"
            strokeWidth="2"
          />
          <path
            d="M-10 65Q70 11 235 72T530 43"
            fill="none"
            stroke="var(--canopy)"
            opacity=".21"
            strokeWidth="2"
          />
          {[0, 1].map((side) => (
            <g key={side} transform={side ? 'translate(500 83) scale(-1 1)' : ''}>
              <ellipse cx="22" cy="1" rx="77" ry="22" fill="var(--canopy)" opacity=".42" />
              <g fill="var(--ridge)">
                <Pine x={7} y={-7} size={1.8} />
                <Pine x={68} y={-7} size={0.83} />
              </g>
              <g fill="var(--canopy)">
                <Pine x={40} y={5} size={1.38} />
                <Pine x={87} y={4} size={0.6} />
              </g>
              <path fill="var(--rock)" d="M17 12l11-12 12 4 6 10zM56 21l9-10 8 10z" />
              <path
                stroke="var(--sun)"
                strokeWidth="3"
                strokeLinecap="round"
                d="M27 40h1m9 6h1m-17 7h1"
              />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

// Keep the scenery stationary while the route scrolls independently above it.
export function OverviewLandscape() {
  return (
    <div className="overview-landscape" aria-hidden="true">
      <TrailScene panoramic />
    </div>
  );
}

// A tiny travelling companion with a glass visor, headphones and a scarf.
export function Explorer() {
  return (
    <svg className="trail-explorer" aria-hidden="true" viewBox="0 0 88 90">
      <g stroke="#12283d" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        <path fill="#ff733e" d="M38 55Q18 63 4 52l5 11-5 6q18 3 34-5Z" />
        <path d="M34 68v12h-5m22-12v12h6" strokeWidth="9" />
        <path fill="#f4fbff" d="M30 52h27l5 21q-18 8-36 0z" />
        <path d="m57 57 12 4 8-12" fill="none" strokeWidth="8" />
        <circle cx="78" cy="47" r="6" fill="#fff" />
        <path fill="#ff733e" d="M24 49h39l-3 11q-16 5-33 0z" />
        <path d="M43 18V9" />
        <circle cx="43" cy="7" r="4" fill="#ffd875" />
        <rect x="14" y="15" width="59" height="39" rx="18" fill="#eefaff" />
        <rect x="20" y="23" width="47" height="24" rx="12" fill="#12283d" />
        <path d="M35 33v5m17-5v5" stroke="#84ffe0" strokeWidth="5" />
        <rect x="9" y="30" width="9" height="16" rx="4" fill="#ffb642" />
        <rect x="69" y="30" width="9" height="16" rx="4" fill="#ffb642" />
      </g>
    </svg>
  );
}
