import React, { useEffect, useRef, useState } from 'react';
import { Explorer } from './TrailScene.jsx';

const key = 'rytmo.trail.guideSeen';
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let seen = false;

function opening() {
  try {
    seen ||= localStorage.getItem(key) === 'yes';
  } catch {
    /* Use memory if storage is blocked. */
  }
  return seen ? (reduced() ? 'ready' : 'moving') : 'guide';
}

export function useTrailIntro(replay) {
  const [phase, setPhase] = useState(() => (replay ? 'ready' : opening()));
  function start(skip = false) {
    seen = true;
    try {
      localStorage.setItem(key, 'yes');
    } catch {
      /* This visit still counts. */
    }
    setPhase(skip || reduced() ? 'ready' : 'moving');
  }
  return { phase, start, setPhase };
}

// The road is drawn in SVG coordinates, with x from 0 to 100 and y in pixels.
// Read that same curve to keep the explorer on the road at any window width.
export function Traveller({ viewport, road, phase, setPhase, current, first }) {
  const robot = useRef(null);
  const stop = phase === 'ready' ? current : first;
  useEffect(() => {
    if (phase === 'ready') return;
    const box = viewport.current;
    const path = road.current;
    const length = path.getTotalLength();
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    function move(progress) {
      const { x, y } = path.getPointAtLength(length * progress);
      robot.current.style.left = x + '%';
      robot.current.style.top = y + 'px';
      box.scrollTop = y - box.clientHeight * 0.6;
    }
    move(0);
    // A new dialog needs its first layout before it can scroll.
    if (phase === 'guide') {
      const id = requestAnimationFrame(() => move(0));
      return () => cancelAnimationFrame(id);
    }
    let frame;
    const start = performance.now();
    function tick(now) {
      // Pause briefly at level one, then ease into the summit.
      const t = motion.matches ? 1 : Math.min(1, Math.max(0, (now - start - 450) / 4000));
      move(t * t * (3 - 2 * t));
      if (t < 1) frame = requestAnimationFrame(tick);
      else setPhase('ready');
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase, road, viewport, setPhase]);
  return (
    <div
      ref={robot}
      className="trail-traveller"
      style={{ left: stop.position.x + '%', top: stop.position.y + 'px' }}
    >
      <Explorer />
    </div>
  );
}

export function TrailIntro({ phase, start, target }) {
  const guide = phase === 'guide';
  return (
    <section className="trail-intro">
      <b className="trail-kicker">{guide ? 'Level 1 of 14' : 'Level 1 → 14'}</b>
      <h3>{guide ? 'Meet your trail guide' : 'On the way to today'}</h3>
      {guide ? (
        <>
          <p>Follow the robot from 13 days ago to today. Tap a level to see or log an activity.</p>
          <p>
            <b>★ Stars</b> · Earn up to three per day at {target}, {Math.ceil(target * 1.5)} and{' '}
            {target * 2} minutes.
          </p>
          <p>
            <b>Weekly gates</b> · Trophies on levels 7 and 14 track your seven-day goal.
          </p>
        </>
      ) : (
        <p>Each stop is one day. The summit is today.</p>
      )}
      <div>
        {guide && (
          <button className="primary" onClick={() => start()}>
            {reduced() ? 'Go to today' : 'Start climb'}
          </button>
        )}
        {(!guide || !reduced()) && (
          <button className="secondary" onClick={() => start(true)}>
            Skip to today
          </button>
        )}
      </div>
    </section>
  );
}
