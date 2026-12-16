import React, { useEffect, useRef, useState } from 'react';
import { Explorer } from './TrailScene.jsx';

const key = 'rytmo.trail.climbed';
let seen = false;

function opening() {
  try {
    seen ||= localStorage.getItem(key) === 'yes';
  } catch {
    /* Memory only when storage is blocked. */
  }
  return seen || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'ready' : 'moving';
}

export function useTrailIntro(replay) {
  const [phase, setPhase] = useState(() => (replay ? 'ready' : opening()));
  return { phase, setPhase };
}

function rememberClimb() {
  seen = true;
  try {
    localStorage.setItem(key, 'yes');
  } catch {
    /* Remember for this page only. */
  }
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
    let frame, start;
    // Wait for a visible map, including when the dashboard has been rearranged.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || entry.intersectionRatio < 0.45) return;
        observer.disconnect();
        rememberClimb();
        start = performance.now();
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.45 },
    );
    observer.observe(box);
    function tick(now) {
      // Pause briefly at level one, then ease into the summit.
      const t = motion.matches ? 1 : Math.min(1, Math.max(0, (now - start - 180) / 1950));
      move(t * t * (3 - 2 * t));
      if (t < 1) frame = requestAnimationFrame(tick);
      else setPhase('ready');
    }
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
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

export function TrailIntro({ onSkip, target }) {
  return (
    <section className="trail-intro">
      <b className="trail-kicker">Level 1 → 14</b>
      <h3>Meet your trail guide</h3>
      <p>Follow the robot to today. Select any level to see or log an activity.</p>
      <p>
        Earn stars at {target}, {Math.ceil(target * 1.5)} and {target * 2} minutes. Trophies mark your
        weekly goals.
      </p>
      <button
        className="secondary"
        onClick={() => {
          rememberClimb();
          onSkip();
        }}
      >
        Skip to today
      </button>
    </section>
  );
}
