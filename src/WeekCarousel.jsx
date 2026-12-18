import React, { useRef, useState, useSyncExternalStore } from 'react';
import { tap } from './feedback.js';
import './week-carousel.css';

// Match the existing phone navigation breakpoint, including changes on rotation.
const phone = window.matchMedia('(max-width: 800px)');
function subscribe(listener) {
  phone.addEventListener('change', listener);
  return () => phone.removeEventListener('change', listener);
}
export function usePhoneLayout() {
  return useSyncExternalStore(subscribe, () => phone.matches);
}

export function WeekCarousel({ rhythm, chart }) {
  const [showChart, setShowChart] = useState(false);
  const start = useRef(null);
  const swiped = useRef(false);

  // With two views, either direction wraps around to the other view.
  function changeView() {
    tap();
    setShowChart((current) => !current);
  }

  function begin(event) {
    swiped.current = false;
    start.current = null;
    if (
      !event.isPrimary ||
      event.pointerType === 'mouse' ||
      event.target.closest('input,select,textarea,.week-arrow')
    )
      return;
    start.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  function end(event) {
    const origin = start.current;
    start.current = null;
    if (!origin || origin.id !== event.pointerId) return;
    const dx = event.clientX - origin.x;
    const dy = event.clientY - origin.y;
    if (Math.abs(dx) < 42 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    swiped.current = true;
    changeView();
  }

  return (
    <section
      className="week-carousel"
      aria-label="Week overview"
      onPointerDown={begin}
      onPointerUp={end}
      onPointerCancel={() => {
        start.current = null;
      }}
      onClickCapture={(event) => {
        // A swipe that starts on a day or chart bar must not select it.
        if (swiped.current && event.detail) {
          event.preventDefault();
          event.stopPropagation();
          swiped.current = false;
        }
      }}
    >
      {['Previous', 'Next'].map((direction) => (
        <button
          key={direction}
          type="button"
          className={'week-arrow ' + direction.toLowerCase()}
          aria-label={direction + ' view'}
          onClick={changeView}
        >
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m9 5 7 7-7 7" />
          </svg>
        </button>
      ))}
      <span className="layout-status" role="status">
        {showChart ? 'Weekly breakdown' : 'Last 7 days'}
      </span>
      <div hidden={showChart}>{rhythm}</div>
      <div hidden={!showChart}>{chart}</div>
    </section>
  );
}
