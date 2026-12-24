import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export interface TooltipProps {
  content?: string;
  children: React.ReactElement;
  placement?: 'top' | 'bottom';
}

/**
 * Instant portal-based tooltip that avoids clipping inside scrollable tables/modals.
 */
export const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  placement = 'top',
}) => {
  const triggerRef = useRef<HTMLSpanElement>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; place: 'top' | 'bottom' } | null>(null);

  if (!content) {
    return children;
  }

  const show = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const useBottom = placement === 'bottom' || (placement === 'top' && rect.top < 40);
    setCoords({
      top: useBottom ? rect.bottom + 6 : rect.top - 6,
      left: Math.min(Math.max(rect.left + rect.width / 2, 12), window.innerWidth - 12),
      place: useBottom ? 'bottom' : 'top',
    });
  };

  const hide = () => setCoords(null);

  return (
    <>
      <span
        ref={triggerRef}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        className="inline-flex"
      >
        {children}
      </span>

      {coords &&
        createPortal(
          <div
            role="tooltip"
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              transform:
                coords.place === 'top'
                  ? 'translate(-50%, -100%)'
                  : 'translate(-50%, 0)',
              zIndex: 99999,
            }}
            className="pointer-events-none px-2 py-1 rounded-md text-[11px] font-medium whitespace-nowrap bg-slate-900 text-white dark:bg-slate-800 dark:text-slate-100 border border-slate-700/60 shadow-lg"
          >
            {content}
          </div>,
          document.body
        )}
    </>
  );
};
