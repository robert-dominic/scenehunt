import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useReducedMotion } from '../../hooks/useMediaQuery';
import { dismissToast, type Toast } from '../../store/toast';
import { Notice } from './Notice';

const DURATION = 2500;
/** Long enough to read the message and reach for Undo. */
const ACTION_DURATION = 4000;
/** Movement below this is a tap, so the action button still works. */
const DRAG_START = 6;
const DISMISS_DISTANCE = 72;
const DISMISS_VELOCITY = 0.4; // px per ms

/** A short message that leaves by itself, or when swiped left, right or down. */
export function ToastNotice({ toast }: { toast: Toast }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; time: number; axis?: 'x' | 'y' } | null>(null);
  const [held, setHeld] = useState(false);
  const reduced = useReducedMotion();

  const leave = (transform: string) => {
    const el = ref.current;
    if (!el) return;
    el.style.pointerEvents = 'none';
    const exit = el.animate(
      { opacity: 0, ...(reduced ? {} : { transform }) },
      { duration: 180, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'forwards' },
    );
    // A newer toast may have replaced this one by now, so only this one is removed.
    exit.onfinish = () => dismissToast(toast.id);
  };

  useEffect(() => {
    if (held) return;
    const timer = setTimeout(() => leave('translateY(12px)'), toast.action ? ACTION_DURATION : DURATION);
    return () => clearTimeout(timer);
  });

  const offset = (e: PointerEvent) => {
    const start = drag.current!;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (!start.axis && Math.hypot(dx, dy) > DRAG_START) start.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    // Pulling up leads nowhere, so it resists.
    return start.axis === 'y' ? (dy > 0 ? dy : dy / 5) : dx;
  };

  const settle = () => {
    drag.current = null;
    setHeld(false);
    if (ref.current) ref.current.style.cssText = '';
  };

  return (
    <Notice
      ref={ref}
      className="min-h-12 touch-none select-none"
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHeld(true); }}
      onPointerLeave={() => { if (!drag.current) setHeld(false); }}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      onPointerDown={(e) => {
        if (drag.current || e.button !== 0) return;
        drag.current = { x: e.clientX, y: e.clientY, time: e.timeStamp };
        setHeld(true);
      }}
      onPointerMove={(e) => {
        if (!drag.current || !e.isPrimary) return;
        const moved = offset(e);
        const { axis } = drag.current;
        if (!axis) return;
        // Capturing also stops the swipe from ending in a click on the button.
        e.currentTarget.setPointerCapture(e.pointerId);
        e.currentTarget.style.transition = 'none';
        e.currentTarget.style.transform = `translate${axis.toUpperCase()}(${moved}px)`;
        e.currentTarget.style.opacity = String(Math.max(0.3, 1 - Math.abs(moved) / 260));
      }}
      onPointerUp={(e) => {
        if (!drag.current || !e.isPrimary) return;
        const moved = offset(e);
        const { axis, time } = drag.current;
        const speed = Math.abs(moved) / Math.max(1, e.timeStamp - time);
        const away = axis === 'x' || moved > 0;
        if (axis && away && (Math.abs(moved) > DISMISS_DISTANCE || speed > DISMISS_VELOCITY)) {
          drag.current = null;
          leave(axis === 'x' ? `translateX(${moved > 0 ? '' : '-'}110%)` : 'translateY(150%)');
        } else {
          settle();
        }
      }}
      onPointerCancel={settle}
    >
      <p className={`flex-1 text-base font-medium ${toast.tone === 'error' ? 'text-danger' : ''}`}>{toast.message}</p>
      {toast.action && (
        <button
          className="min-h-11 px-3 font-bold text-accent-text"
          onClick={() => { dismissToast(toast.id); toast.action?.run(); }}
        >
          {toast.action.label}
        </button>
      )}
    </Notice>
  );
}
