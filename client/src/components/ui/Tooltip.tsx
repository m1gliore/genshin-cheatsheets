import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type {
  FocusEvent as ReactFocusEvent,
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

interface Stat {
  label: string;
  value: string;
}

interface TooltipProps {
  children: ReactNode;
  title: string;
  stats?: Stat[];
  description?: string;
  position?: 'top' | 'bottom';
  align?: 'left' | 'center' | 'right';
}

interface TooltipCoords {
  top: number;
  left: number;
  placement: 'top' | 'bottom';
  arrowLeft: number;
}

const VIEWPORT_MARGIN = 8;
const TOOLTIP_GAP = 12;
const HOVER_CLOSE_DELAY = 120;

// Сохраняем стабильные ключи без индексов, даже если в списке есть
// одинаковые строки (например, два бонуса «2 части» у сборки 2+2).
function getKeyedStats(stats: Stat[]): Array<Stat & { key: string }> {
  const counts = new Map<string, number>();
  return stats.map((stat) => {
    const baseKey = `${stat.label}|${stat.value}`;
    const occurrence = (counts.get(baseKey) ?? 0) + 1;
    counts.set(baseKey, occurrence);
    return { ...stat, key: `${baseKey}|${occurrence}` };
  });
}

export default function Tooltip({
  children,
  title,
  stats,
  description,
  position = 'top',
  align = 'center',
}: TooltipProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<TooltipCoords | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointerTypeRef = useRef<string | null>(null);
  const tooltipId = useId();

  const cancelScheduledClose = useCallback(() => {
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleClose = useCallback(() => {
    cancelScheduledClose();
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      setOpen(false);
    }, HOVER_CLOSE_DELAY);
  }, [cancelScheduledClose]);

  useEffect(() => {
    return cancelScheduledClose;
  }, [cancelScheduledClose]);

  // Закрытие по клику/тапу вне тултипа и по Escape.
  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target) || tooltipRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  // Тултип рендерится в portal (position: fixed), поэтому не обрезается
  // overflow-контейнерами карточки. Позиция пересчитывается с flip/shift.
  useLayoutEffect(() => {
    if (!open) return;

    const updatePosition = () => {
      const trigger = triggerRef.current;
      const tooltip = tooltipRef.current;
      if (!trigger || !tooltip) return;

      const triggerRect = trigger.getBoundingClientRect();
      const tooltipRect = tooltip.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      const spaceAbove = triggerRect.top - TOOLTIP_GAP - VIEWPORT_MARGIN;
      const spaceBelow = viewportHeight - triggerRect.bottom - TOOLTIP_GAP - VIEWPORT_MARGIN;
      let placement: 'top' | 'bottom' = position;
      if (placement === 'top' && tooltipRect.height > spaceAbove && spaceBelow > spaceAbove) {
        placement = 'bottom';
      } else if (
        placement === 'bottom' &&
        tooltipRect.height > spaceBelow &&
        spaceAbove > spaceBelow
      ) {
        placement = 'top';
      }

      const rawTop =
        placement === 'top'
          ? triggerRect.top - TOOLTIP_GAP - tooltipRect.height
          : triggerRect.bottom + TOOLTIP_GAP;
      const maxTop = Math.max(
        VIEWPORT_MARGIN,
        viewportHeight - tooltipRect.height - VIEWPORT_MARGIN,
      );
      const top = Math.min(Math.max(rawTop, VIEWPORT_MARGIN), maxTop);

      let rawLeft: number;
      if (align === 'left') {
        rawLeft = triggerRect.left;
      } else if (align === 'right') {
        rawLeft = triggerRect.right - tooltipRect.width;
      } else {
        rawLeft = triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2;
      }
      const maxLeft = Math.max(
        VIEWPORT_MARGIN,
        viewportWidth - tooltipRect.width - VIEWPORT_MARGIN,
      );
      const left = Math.min(Math.max(rawLeft, VIEWPORT_MARGIN), maxLeft);

      const triggerCenter = triggerRect.left + triggerRect.width / 2;
      const arrowLeft = Math.min(
        Math.max(triggerCenter - left, 16),
        Math.max(16, tooltipRect.width - 16),
      );

      setCoords({ top, left, placement, arrowLeft });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updatePosition);
      if (tooltipRef.current) observer.observe(tooltipRef.current);
      if (triggerRef.current) observer.observe(triggerRef.current);
    }

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
      observer?.disconnect();
    };
  }, [open, position, align]);

  const handlePointerEnter = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    cancelScheduledClose();
    setOpen(true);
  };

  const handlePointerLeave = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    scheduleClose();
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointerTypeRef.current = event.pointerType;
  };

  const handleFocus = () => {
    // На тач-устройствах показом управляет клик, чтобы focus не открывал и не закрывал тултип.
    if (pointerTypeRef.current === 'touch' || pointerTypeRef.current === 'pen') return;
    cancelScheduledClose();
    setOpen(true);
  };

  const handleBlur = (event: ReactFocusEvent<HTMLDivElement>) => {
    const nextTarget = event.relatedTarget as Node | null;
    if (
      nextTarget &&
      (triggerRef.current?.contains(nextTarget) || tooltipRef.current?.contains(nextTarget))
    ) {
      return;
    }
    scheduleClose();
  };

  const handleClick = () => {
    if (pointerTypeRef.current === 'touch' || pointerTypeRef.current === 'pen') {
      cancelScheduledClose();
      setOpen((prev) => !prev);
    }
  };

  const handleTriggerKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    cancelScheduledClose();
    setOpen((prev) => !prev);
  };

  const handleTooltipPointerEnter = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') cancelScheduledClose();
  };

  const keyedStats = stats ? getKeyedStats(stats) : [];

  const tooltip = open
    ? createPortal(
        <div
          ref={tooltipRef}
          id={tooltipId}
          role="tooltip"
          style={{
            position: 'fixed',
            top: coords?.top ?? 0,
            left: coords?.left ?? 0,
            visibility: coords ? 'visible' : 'hidden',
          }}
          className="z-[1000] flex max-h-[calc(100vh-1rem)] w-80 max-w-[calc(100vw-1rem)] flex-col rounded-xl border border-slate-700 bg-slate-900 p-5 text-left text-slate-100 shadow-2xl"
          onPointerEnter={handleTooltipPointerEnter}
          onPointerLeave={handlePointerLeave}
        >
          {coords && (
            <div
              aria-hidden="true"
              style={{ left: coords.arrowLeft }}
              className={`pointer-events-none absolute h-0 w-0 -translate-x-1/2 border-8 border-transparent ${
                coords.placement === 'top'
                  ? 'top-full border-t-slate-900'
                  : 'bottom-full border-b-slate-900'
              }`}
            />
          )}

          <h4 className="mb-3 shrink-0 border-b border-slate-600 pb-2 text-lg font-bold leading-tight text-white">
            {title}
          </h4>

          <div className="scrollbar-thin scrollbar-thumb-slate-600 scrollbar-track-transparent flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-2">
            {keyedStats.length > 0 && (
              <div className="space-y-2">
                {keyedStats.map((stat) => (
                  <div key={stat.key} className="text-sm leading-relaxed">
                    <span className="font-bold text-slate-400">{stat.label}: </span>
                    <span className="text-amber-100">{stat.value}</span>
                  </div>
                ))}
              </div>
            )}

            {description && (
              <div className="text-sm leading-relaxed text-slate-300">{description}</div>
            )}
          </div>
        </div>,
        document.body,
      )
    : null;

  return (
    <>
      <div
        ref={triggerRef}
        role="button"
        aria-label={`Подробнее: ${title}`}
        tabIndex={0}
        aria-describedby={open ? tooltipId : undefined}
        className="group relative flex w-full justify-center rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onClick={handleClick}
        onKeyDown={handleTriggerKeyDown}
      >
        {children}
      </div>
      {tooltip}
    </>
  );
}
