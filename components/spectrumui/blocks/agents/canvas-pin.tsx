'use client';

import * as React from 'react';
import {
  Icon,
  KitStyles,
  PixelMark,
  cn,
  findAgent,
  formatDuration,
  useInterval,
} from './agent-kit';

/**
 * Where each agent is on a shared canvas. A pin is a 30px teardrop in the
 * agent's colour holding its pixel mark; click it, or reach it with the
 * keyboard, and width, height and radius morph together into a small card
 * with the agent's name, role, what it is doing and for how long. One pin is
 * open at a time; click again or press Escape to fold it back.
 */

const CSS = `
.ui-cp { width: 100%; max-width: 520px; --ui-cp-w: 220px; --ui-cp-h: 108px; --ui-cp-sx: 1; }
.ui-cp__canvas {
  position: relative; height: 280px; overflow: hidden;
  background-color: var(--ui-surface); border-radius: var(--ui-radius-lg); box-shadow: var(--ui-shadow-card);
  background-image: radial-gradient(var(--ui-line) 1px, transparent 1.5px); background-size: 16px 16px; background-position: 8px 8px;
}
.ui-cp__pin {
  position: absolute; top: 0; left: 0; width: 30px; height: 30px; z-index: 1;
  border-radius: 15px 15px 15px 3px; text-align: start; color: var(--ui-ink);
  background: color-mix(in srgb, var(--agent) 12%, var(--ui-surface));
  box-shadow: inset 0 0 0 1.5px var(--agent);
  transform: translate(calc(var(--x) * var(--ui-cp-sx)), var(--y));
  transition: width 320ms var(--ui-ease), height 320ms var(--ui-ease), border-radius 320ms var(--ui-ease),
    transform 320ms var(--ui-ease), background-color 160ms ease, box-shadow 160ms ease;
  will-change: width, height;
}
.ui-cp__pin[aria-expanded="true"] {
  width: var(--ui-cp-w); height: var(--ui-cp-h); border-radius: var(--ui-radius-lg); z-index: 2;
  background: var(--ui-surface); box-shadow: inset 0 0 0 1.5px var(--agent), var(--ui-shadow-popover);
}
.ui-cp__pin[data-edge="right"][aria-expanded="true"] { transform: translate(calc(var(--x) * var(--ui-cp-sx) - var(--ui-cp-w) + 30px), var(--y)); }
.ui-cp__pin[data-edge="bottom"][aria-expanded="true"] { transform: translate(calc(var(--x) * var(--ui-cp-sx)), calc(var(--y) - var(--ui-cp-h) + 30px)); }
.ui-cp__pin[data-edge="right bottom"][aria-expanded="true"] { transform: translate(calc(var(--x) * var(--ui-cp-sx) - var(--ui-cp-w) + 30px), calc(var(--y) - var(--ui-cp-h) + 30px)); }
.ui-cp__mark { position: absolute; top: 7px; left: 7px; transition: top 320ms var(--ui-ease), left 320ms var(--ui-ease); }
.ui-cp__pin[aria-expanded="true"] .ui-cp__mark { top: 12px; left: 12px; }
.ui-cp__body {
  position: absolute; inset: 12px; display: flex; flex-direction: column; min-width: 0;
  opacity: 0; transition: opacity 120ms ease; pointer-events: none; width: calc(var(--ui-cp-w) - 24px);
}
.ui-cp__pin[aria-expanded="true"] .ui-cp__body { opacity: 1; transition: opacity 160ms ease 140ms; }
.ui-cp__name { display: flex; align-items: baseline; gap: 6px; height: 20px; padding-inline-start: 24px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-cp__name b { font-weight: 500; color: var(--ui-ink); }
.ui-cp__name span { font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); }
.ui-cp__task { margin-top: 4px; color: var(--ui-text); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
.ui-cp__time { margin-top: auto; display: flex; align-items: center; gap: 4px; font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); font-variant-numeric: tabular-nums; }
.ui-cp__time svg { color: var(--ui-muted); }
.ui-cp__foot { display: flex; align-items: center; gap: 8px; height: 20px; margin-top: 8px; padding: 0 2px; font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); font-variant-numeric: tabular-nums; }

@media (pointer: coarse) {
  .ui-cp__pin::before { content: ""; position: absolute; inset: -6px; }
}
@container (max-width: 440px) {
  .ui-cp { --ui-cp-sx: .7; --ui-cp-w: 200px; }
}
@media (hover: hover) {
  .ui-cp__pin:hover { background: color-mix(in srgb, var(--agent) 22%, var(--ui-surface)); }
}
`;

export type CanvasPinVariant = 'Pins' | 'Expanded';

export interface CanvasPinItem {
  agentId: string;
  /** Pixel offset from the canvas's top-left. */
  x: number;
  y: number;
  task: string;
  /** How long the agent had been on the task when the block mounted. */
  sinceMs?: number;
  /** Which way the card opens when the pin sits near an edge. */
  edge?: 'right' | 'bottom' | 'right bottom';
}

export interface CanvasPinProps {
  pins?: CanvasPinItem[];
  variant?: CanvasPinVariant;
  /** `Expanded` only: the pin that starts open (defaults to the first). */
  defaultOpen?: string;
  onOpen?: (agentId: string | null) => void;
  className?: string;
}

const DEFAULT_PINS: CanvasPinItem[] = [
  {
    agentId: 'juniper',
    x: 56,
    y: 48,
    task: 'Fix the failing lane-report test',
    sinceMs: 4 * 60_000 + 12_000,
  },
  {
    agentId: 'sable',
    x: 352,
    y: 92,
    task: 'Review the diff in lib/sla.ts',
    sinceMs: 48_000,
    edge: 'right',
  },
  {
    agentId: 'atlas',
    x: 188,
    y: 196,
    task: 'Find where GRACE_HOURS is read in staging',
    sinceMs: 2 * 60_000 + 31_000,
    edge: 'bottom',
  },
];

export function CanvasPin({
  pins = DEFAULT_PINS,
  variant = 'Pins',
  defaultOpen,
  onOpen,
  className,
}: CanvasPinProps) {
  const [open, setOpen] = React.useState<string | null>(
    variant === 'Expanded' ? (defaultOpen ?? pins[0]?.agentId ?? null) : null,
  );
  const [mounted] = React.useState(() => Date.now());
  const [now, setNow] = React.useState(mounted);
  const pointer = React.useRef(false);
  const buttons = React.useRef<Record<string, HTMLButtonElement | null>>({});

  // Only the open card shows a timer, so the clock ticks only while one is open.
  useInterval(() => setNow(Date.now()), open ? 1000 : null);

  function set(next: string | null) {
    setOpen(next);
    onOpen?.(next);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      buttons.current[open]?.focus();
      set(null);
    }
  }

  return (
    <div
      className={cn('ui-agent ui-cp', className)}
      data-variant={variant}
      data-open={open ?? undefined}
      onKeyDown={onKeyDown}
    >
      <KitStyles />
      <style href="ui-canvas-pin" precedence="ui-agent-block">
        {CSS}
      </style>
      <div className="ui-cp__canvas" role="group" aria-label="Agents on the canvas">
        {pins.map((pin) => {
          const agent = findAgent(pin.agentId);
          const isOpen = open === pin.agentId;
          const elapsed = (pin.sinceMs ?? 0) + (now - mounted);
          return (
            <button
              key={pin.agentId}
              ref={(node) => {
                buttons.current[pin.agentId] = node;
              }}
              type="button"
              className="ui-cp__pin"
              aria-expanded={isOpen}
              aria-label={isOpen ? undefined : `${agent.name}, ${agent.role}`}
              data-edge={pin.edge}
              style={
                {
                  '--agent': agent.color,
                  '--x': `${pin.x}px`,
                  '--y': `${pin.y}px`,
                } as React.CSSProperties
              }
              onPointerDown={() => {
                pointer.current = true;
              }}
              onFocus={() => {
                // Keyboard focus opens; a pointer press is handled by click.
                if (!pointer.current && !isOpen) set(pin.agentId);
                pointer.current = false;
              }}
              onClick={() => {
                pointer.current = false;
                set(isOpen ? null : pin.agentId);
              }}
            >
              <PixelMark id={agent.id} color={agent.color} working className="ui-cp__mark" />
              <span className="ui-cp__body" aria-hidden={!isOpen}>
                <span className="ui-cp__name">
                  <b>{agent.name}</b>
                  <span>{agent.role}</span>
                </span>
                <span className="ui-cp__task">{pin.task}</span>
                <span className="ui-cp__time">
                  <Icon.Clock size={12} />
                  {formatDuration(elapsed)}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="ui-cp__foot" aria-live="polite">
        {pins.length} agents on the canvas
        {open && ` · ${findAgent(open).name} open`}
      </div>
    </div>
  );
}

export default CanvasPin;
