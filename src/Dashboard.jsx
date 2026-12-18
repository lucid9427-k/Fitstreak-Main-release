import { WeekCarousel } from './WeekCarousel.jsx';
import { store } from './storage.js';
import { tap } from './feedback.js';
import React, { useEffect, useRef, useState } from 'react';

const names = {
  rhythm: 'Last 14 days',
  alerts: 'Your week so far',
  chart: 'Weekly charts',
  timer: 'Session timer',
};
const defaults = ['rhythm', 'alerts', 'timer', 'chart'];
const layoutKey = 'rytmo-overview-order-v1';

// Keep saved cards in the chosen order, skip retired cards and append any new ones.
function readOrder() {
  try {
    const saved = JSON.parse(store.get(layoutKey));
    if (Array.isArray(saved))
      return [...new Set([...saved.filter((k) => defaults.includes(k)), ...defaults])];
  } catch {
    /* A private browser may block storage. */
  }
  return defaults;
}

export function Dashboard({ cards, visible, customize, phone, touring }) {
  const [savedOrder, setOrder] = useState(readOrder);
  // Keep the desktop chart position when the phone shows both views together.
  const order = phone ? savedOrder.filter((id) => id !== 'chart') : savedOrder;
  const label = (id) => (phone && id === 'rhythm' ? 'Week overview' : names[id]);
  const [menu, setMenu] = useState(null);
  const [drag, setDrag] = useState(null);
  const [message, setMessage] = useState('');
  const pending = useRef(null);
  const ghost = useRef(null);
  const suppressClick = useRef(false);

  function cancel() {
    const p = pending.current;
    if (p) {
      clearTimeout(p.timer);
      cancelAnimationFrame(p.frame);
      pending.current = null;
    }
    setDrag(null);
  }

  useEffect(() => {
    function escape(e) {
      if (e.key === 'Escape' || e.type === 'blur') {
        cancel();
        setMenu(null);
      }
    }
    function preventScroll(e) {
      if (pending.current?.active && e.cancelable) e.preventDefault();
    }
    window.addEventListener('keydown', escape);
    window.addEventListener('blur', escape);
    window.addEventListener('touchmove', preventScroll, { passive: false });
    return () => {
      window.removeEventListener('keydown', escape);
      window.removeEventListener('blur', escape);
      window.removeEventListener('touchmove', preventScroll);
      cancel();
    };
  }, []);

  useEffect(() => {
    if (!visible || !customize) {
      cancel();
      setMenu(null);
    }
  }, [visible, customize, phone]);

  useEffect(() => {
    if (!menu) return;
    const grip = document.getElementById('move-' + menu);
    grip?.nextElementSibling?.scrollIntoView({ block: 'nearest' });
    function outside(e) {
      if (!e.target.closest('.tile-menu, .tile-grip')) setMenu(null);
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [menu]);

  function commit(next, text) {
    tap(15);
    setOrder(next);
    setMenu(null);
    if (store.set(layoutKey, JSON.stringify(next))) {
      setMessage(text);
    } else {
      setMessage('Layout changed for this visit only.');
    }
  }

  function move(id, target) {
    if (!target || target === id) return;
    const next = order.filter((k) => k !== id);
    const index = order.indexOf(target);
    next.splice(index, 0, id);
    if (phone) next.splice(savedOrder.indexOf('chart'), 0, 'chart');
    commit(next, label(id) + ' moved to position ' + (index + 1));
    requestAnimationFrame(() => document.getElementById('move-' + id)?.focus());
  }

  function track(p) {
    const edge = window.innerWidth <= 800 ? 94 : 40;
    const offset = p.y < 40 ? -6 : p.y > window.innerHeight - edge ? 6 : 0;
    // Give quick drops near the screen edge time to land before scrolling.
    if (offset !== p.offset) {
      p.offset = offset;
      p.scrollAfter = performance.now() + 250;
    }
    if (offset && performance.now() >= p.scrollAfter) window.scrollBy(0, offset);
    if (ghost.current) {
      ghost.current.style.left =
        Math.max(8, Math.min(p.x + 12, innerWidth - ghost.current.offsetWidth - 8)) + 'px';
      ghost.current.style.top = Math.max(8, p.y - 50) + 'px';
    }
    const over = document.elementFromPoint(p.x, p.y)?.closest('[data-tile]')?.dataset.tile;
    if (over !== p.over) {
      p.over = over;
      setDrag({ id: p.id, over });
    }
    p.frame = requestAnimationFrame(() => track(p));
  }

  function start(e, id) {
    if (!customize) return;
    suppressClick.current = false;
    const handle = e.target.closest('.tile-grip');
    if (
      pending.current ||
      !e.isPrimary ||
      e.button !== 0 ||
      (!handle && e.target.closest('button,input,select,a,label,dialog,textarea'))
    )
      return;
    const tile = e.currentTarget;
    const p = { id, pointer: e.pointerId, x: e.clientX, y: e.clientY };
    pending.current = p;
    // A mouse can drag the grip immediately. A held card also works on touch.
    p.direct = handle && e.pointerType === 'mouse';
    if (p.direct) handle.setPointerCapture(p.pointer);
    p.activate = () => {
      if (!tile.isConnected) return cancel();
      tile.setPointerCapture(p.pointer);
      p.active = true;
      suppressClick.current = true;
      setMenu(null);
      setDrag({ id });
      track(p);
    };
    p.timer = setTimeout(p.activate, 380);
  }

  function update(e) {
    const p = pending.current;
    if (!p || p.pointer !== e.pointerId) return;
    if (!p.active) {
      if (Math.hypot(p.x - e.clientX, p.y - e.clientY) <= 9) return;
      if (!p.direct) return cancel();
      clearTimeout(p.timer);
      p.activate();
    }
    p.x = e.clientX;
    p.y = e.clientY;
  }

  function finish(e) {
    const p = pending.current;
    if (!p || p.pointer !== e.pointerId) return;
    if (p.active)
      move(p.id, document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-tile]')?.dataset.tile);
    cancel();
  }

  return (
    <section
      className="dashboard"
      data-default={savedOrder.join() === defaults.join()}
      data-away={!visible}
      data-customize={customize}
      aria-label="Overview cards"
      onClickCapture={(e) => {
        if (suppressClick.current && e.detail) {
          e.stopPropagation();
          e.preventDefault();
          suppressClick.current = false;
        }
      }}
    >
      {order.map((id, i) => {
        const wide = id === 'rhythm' || id === 'chart';
        return (
          <div
            key={id}
            data-tile={id}
            className={
              'tile' +
              (wide ? ' wide' : '') +
              (drag?.id === id ? ' moving' : drag?.over === id ? ' destination' : '')
            }
            onPointerDown={(e) => start(e, id)}
            onPointerMove={update}
            onPointerUp={finish}
            onPointerLeave={() => {
              if (!pending.current?.active) cancel();
            }}
            onPointerCancel={cancel}
            onLostPointerCapture={(e) => {
              if (e.target === e.currentTarget) cancel();
            }}
            onContextMenu={(e) => {
              if (pending.current || e.target.closest('.tile-grip')) e.preventDefault();
            }}
          >
            {customize && (
              <button
                id={'move-' + id}
                className="tile-grip"
                aria-label={'Move ' + label(id)}
                aria-expanded={menu === id}
                title="Hold and drag, or tap to reorder"
                onClick={() => setMenu(menu === id ? null : id)}
              >
                <svg width="18" height="22" viewBox="0 0 18 22" aria-hidden="true" fill="currentColor">
                  {[5, 13].map((x) =>
                    [4, 11, 18].map((y) => <circle key={x + '-' + y} cx={x} cy={y} r="1.8" />),
                  )}
                </svg>
              </button>
            )}
            {customize && menu === id && (
              <div className="tile-menu">
                <small>Drag this card to reposition it</small>
                <button disabled={!i} onClick={() => move(id, order[i - 1])}>
                  Move back one position
                </button>
                <button disabled={i === order.length - 1} onClick={() => move(id, order[i + 1])}>
                  Move forward one position
                </button>
                <button onClick={() => commit(defaults, 'Layout restored')}>Reset layout</button>
                <button onClick={() => setMenu(null)}>Close</button>
              </div>
            )}
            {phone && id === 'rhythm' ? (
              <WeekCarousel
                key={touring ? 'tour' : 'overview'}
                rhythm={cards.rhythm}
                chart={cards.chart}
              />
            ) : (
              cards[id]
            )}
          </div>
        );
      })}
      {drag && (
        <div className="tile-ghost" ref={ghost}>
          {label(drag.id)}
        </div>
      )}
      <span className="layout-status" role="status">
        {message}
      </span>
    </section>
  );
}
