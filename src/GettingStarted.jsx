import React, { useLayoutEffect, useRef, useState } from 'react';
import mark from './rytmo.svg';
import './getting-started.css';

export function Welcome({ onClose, onDemo, onTour }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    dialog.querySelector('.primary').focus({ preventScroll: true });
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} className="welcome" aria-labelledby="welcome-title" onCancel={onClose}>
      <div className="welcome-top">
        <img src={mark} alt="" width="48" height="48" />
        <button className="quiet" onClick={onClose}>
          Skip
        </button>
      </div>
      <h2 id="welcome-title">Welcome to Rytmo</h2>
      <p>One step at a time.</p>
      <ol>
        <li>
          <b>Already finished?</b> Log what you did and how long it took.
        </li>
        <li>
          <b>Starting now?</b> Choose an activity and start the timer.
        </li>
        <li>
          <b>Check your progress.</b> See your streak, weekly goal and medals.
        </li>
      </ol>
      <p className="welcome-tip">
        Use fictional data only. Try nine sample sessions in the demo without changing your saved
        log.
      </p>
      <div className="welcome-actions">
        <button className="primary" autoFocus onClick={onClose}>
          Get started
        </button>
        <button className="secondary" onClick={onDemo}>
          Explore demo
        </button>
      </div>
      <button className="quiet" onClick={onTour}>
        Take a quick tour
      </button>
    </dialog>
  );
}

// Point to the real controls so the tour follows the chosen dashboard order.
function tourStops(phone, demo) {
  return [
    [
      '.hero-actions',
      'Log or time a session',
      'Log a finished activity with its date, minutes and energy level. Or start a timer and review after two minutes.',
    ],
    [
      'nav [data-page="History"]',
      phone ? 'Find sessions in Log' : 'Find sessions in Activity log',
      (demo
        ? 'Demo changes disappear on exit or refresh.'
        : 'This browser keeps your saved sessions after a refresh.') +
        ' Search notes, filter by date or activity, and edit or delete entries here.',
    ],
    [
      '.dashboard .hero-goal',
      'Set your weekly goal',
      'Select the ring to change your target in minutes. It counts today and the previous six days.',
    ],
    [
      phone ? '.dashboard .week-arrow.next' : '.dashboard .analytics h2',
      'Explore your week',
      phone
        ? 'The arrows switch between your seven-day chain and charts. Select a day or activity to see its sessions.'
        : 'Filled circles mark active days in your 14-day chain. Select a chart bar to see the sessions behind it.',
    ],
    [
      '.dashboard [data-tile="alerts"] h3',
      'See what changed',
      'These two messages track your last activity and the minutes left to your goal. Log a session to see them update.',
    ],
  ];
}

export function Tour({ onClose, phone, demo }) {
  const dialog = useRef(null),
    focus = useRef(null),
    tip = useRef(null);
  const [step, setStep] = useState(0);
  const stops = tourStops(phone, demo);
  const [selector, title, description] = stops[step];
  useLayoutEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => {
      el.close();
      window.scrollTo(0, 0);
    };
  }, []);
  useLayoutEffect(() => {
    // Locate the actual card, even if the user has rearranged the dashboard.
    function position() {
      const target = document.querySelector(selector);
      if (!target) return;
      const panel = tip.current;
      const pad = 12;
      const top = document.querySelector('.demo-bar')?.offsetHeight || 0;
      const area = window.innerHeight - panel.offsetHeight - 3 * pad - top;
      const initial = target.getBoundingClientRect();
      if (!target.closest('nav'))
        window.scrollBy({
          top: initial.top - top - pad - Math.max(0, (area - initial.height) / 2),
          behavior: 'instant',
        });
      const box = target.getBoundingClientRect();
      Object.assign(focus.current.style, {
        left: box.left - 4 + 'px',
        top: box.top - 4 + 'px',
        width: box.width + 8 + 'px',
        height: box.height + 8 + 'px',
      });
      const bottom = window.innerHeight - panel.offsetHeight - pad;
      panel.style.top =
        (box.bottom + pad < bottom
          ? box.bottom + pad
          : box.top > panel.offsetHeight + pad * 2
            ? box.top - panel.offsetHeight - pad
            : bottom) + 'px';
    }
    position();
    window.addEventListener('resize', position);
    return () => window.removeEventListener('resize', position);
  }, [selector, phone]);
  return (
    <dialog className="tour" ref={dialog} aria-label="Overview tour" onCancel={onClose}>
      <div className="tour-focus" ref={focus} />
      <section ref={tip}>
        <div aria-live="polite" aria-atomic="true">
          <small>
            Step {step + 1} of {stops.length}
          </small>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <div className="tour-actions">
          <button className="quiet" onClick={onClose}>
            Skip tour
          </button>
          {step > 0 && (
            <button className="secondary" onClick={() => setStep(step - 1)}>
              Back
            </button>
          )}
          <button
            className="primary"
            onClick={() => (step === stops.length - 1 ? onClose() : setStep(step + 1))}
          >
            {step === stops.length - 1 ? 'Finish' : 'Next'}
          </button>
        </div>
      </section>
    </dialog>
  );
}
