'use client';

import * as React from 'react';
import { Button, Icon, KitStyles, cn, findAgent, useInterval, useReducedMotion } from './agent-kit';

/**
 * Three agents on one document. Each cursor is an arrow in its agent's colour
 * with a name pill beside it, positioned with a transform so the browser can
 * composite it. Gliding moves them to new spots on the long curve and pops
 * the arrow on arrival; Typing parks one at a line and follows the letters at
 * 110ms linear while a caret blinks in hard steps and holds still as text
 * appears; Idle dims them and leaves them be. Click the page and the first
 * cursor comes to you, dipping on the press.
 */

const CSS = `
.ui-lc { width: 100%; max-width: 560px; --ui-lc-pill-ink: #ffffff; }
.ui-lc__canvas {
  position: relative; height: 260px; overflow: hidden; padding: 20px;
  border-radius: var(--ui-radius-lg); background: var(--ui-surface); box-shadow: var(--ui-shadow-card);
  user-select: none; -webkit-user-select: none;
}
.ui-lc__doc { position: relative; pointer-events: none; }
.ui-lc__titlebar { width: 46%; height: 14px; margin-bottom: 16px; border-radius: var(--ui-radius-sm); background: var(--ui-subtle-strong); }
.ui-lc__slot { display: flex; align-items: center; height: 20px; }
.ui-lc__bar { height: 8px; width: var(--bar); border-radius: 4px; background: var(--ui-subtle-strong); }
.ui-lc__slot[data-gap] { height: 32px; }
.ui-lc__typed { display: inline-flex; align-items: center; height: 16px; font-size: 12.5px; line-height: 16px; letter-spacing: 0; color: var(--ui-ink); white-space: pre; }
.ui-lc__typed .ui-agent__caret { height: 12px; margin-inline-start: 1px; vertical-align: 0; }

.ui-lc__layer { position: absolute; inset: 0; pointer-events: none; }
.ui-lc__cursor {
  position: absolute; left: 0; top: 0; will-change: transform;
  transition: transform 700ms var(--ui-ease), opacity 160ms ease;
  transition-delay: calc(var(--k, 0) * 90ms), 0ms;
}
.ui-lc__cursor[data-typing] { transition: transform 110ms linear; transition-delay: 0ms; }
.ui-lc[data-variant="Idle"] .ui-lc__cursor { opacity: .4; }
.ui-lc__arrow {
  display: block; margin: -3px 0 0 -4px; transform-origin: 4px 3px;
  filter: var(--ui-shadow-cursor); transition: transform 110ms var(--ui-ease-ui);
}
.ui-lc__cursor[data-press] .ui-lc__arrow { transform: scale(.82); }
.ui-lc__cursor[data-arrive] .ui-lc__arrow { animation: ui-lc-arrive 320ms var(--ui-spring) both; }
@keyframes ui-lc-arrive { 0% { transform: scale(.85); } }
.ui-lc__pill {
  position: absolute; left: 12px; top: 14px; height: 20px; padding: 0 6px;
  border-radius: var(--ui-radius-sm); background: var(--agent); color: var(--ui-lc-pill-ink);
  font-size: 11px; line-height: 20px; font-weight: 500; letter-spacing: 0; white-space: nowrap;
}

.ui-lc__foot { display: flex; align-items: center; gap: 8px; margin-top: 8px; min-height: 24px; }
.ui-lc__pause { margin-inline-start: auto; }
.ui-lc__foot .ui-agent__meta { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

@media (prefers-reduced-motion: reduce) {
  .ui-lc__cursor { transition: none; }
}
@container (max-width: 480px) {
  .ui-lc__canvas { padding: 16px; }
  .ui-lc__titlebar { width: 64%; }
}
`;

export type LiveCursorsVariant = 'Gliding' | 'Typing' | 'Idle';

export interface CursorAgent {
  /** An id from the kit's AGENTS; name and colour come from there. */
  id: string;
  x: number;
  y: number;
}

export interface LiveCursorsProps {
  cursors?: CursorAgent[];
  /** The sentence the typing cursor writes, in `Typing`. */
  text?: string;
  variant?: LiveCursorsVariant;
  /** Milliseconds between glides. */
  glideMs?: number;
  className?: string;
}

const DEFAULT_CURSORS: CursorAgent[] = [
  { id: 'juniper', x: 132, y: 196 },
  { id: 'sable', x: 318, y: 156 },
  { id: 'quill', x: 232, y: 58 },
];

const PAD = 20;
/** Slot i starts at PAD + title (14) + gap (16) + i × 20. */
const SLOT_TOP = PAD + 14 + 16;
const BARS = ['100%', '92%', '78%', '100%', '58%', '100%', '86%', '40%'];
const TYPED_SLOT = 3;
const PRESS_MS = 110;
const ARRIVE_MS = 320;

export function LiveCursors({
  cursors = DEFAULT_CURSORS,
  text = 'Grace stays at 48h in staging; the test expected 24h.',
  variant = 'Gliding',
  glideMs = 1600,
  className,
}: LiveCursorsProps) {
  const reduced = useReducedMotion();
  const typingId = cursors[1]?.id ?? cursors[0]?.id;
  const [positions, setPositions] = React.useState<Record<string, { x: number; y: number }>>(() =>
    Object.fromEntries(cursors.map((cursor) => [cursor.id, { x: cursor.x, y: cursor.y }])),
  );
  const [typed, setTyped] = React.useState(0);
  const [holding, setHolding] = React.useState(false);
  const [textWidth, setTextWidth] = React.useState(0);
  const [pressed, setPressed] = React.useState(false);
  const [arrived, setArrived] = React.useState<string[]>([]);
  const [paused, setPaused] = React.useState(false);
  const canvasRef = React.useRef<HTMLDivElement>(null);
  const typedRef = React.useRef<HTMLSpanElement>(null);
  const timers = React.useRef<Array<ReturnType<typeof setTimeout>>>([]);

  React.useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const gliding = variant === 'Gliding' && !reduced && !paused;
  const typing = variant === 'Typing';

  // Gliding: every cursor picks a new spot inside the page, staggered by CSS.
  useInterval(
    () => {
      const canvas = canvasRef.current;
      const w = canvas ? canvas.clientWidth : 520;
      setPositions((current) =>
        Object.fromEntries(
          Object.keys(current).map((id) => [
            id,
            {
              x: Math.round(PAD + 8 + Math.random() * (w - PAD * 2 - 96)),
              y: Math.round(PAD + 8 + Math.random() * 192),
            },
          ]),
        ),
      );
    },
    gliding ? glideMs : null,
  );

  // Typing: letters land one at a time, then the line holds, then it clears.
  useInterval(
    () => {
      if (holding) {
        setHolding(false);
        setTyped(0);
      } else if (typed < text.length) {
        setTyped((n) => n + 1);
      } else {
        setHolding(true);
      }
    },
    typing ? (holding ? 2200 : typed < text.length ? 64 : 900) : null,
  );

  // The typing cursor follows the measured width of what has been typed.
  React.useEffect(() => {
    const span = typedRef.current;
    if (!span || !typing) return;
    const observer = new ResizeObserver(([entry]) => setTextWidth(entry.contentRect.width));
    observer.observe(span);
    return () => observer.disconnect();
  }, [typing]);

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    const first = cursors[0];
    if (!first || (typing && first.id === typingId)) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.round(event.clientX - rect.left);
    const y = Math.round(event.clientY - rect.top);
    setPositions((current) => ({ ...current, [first.id]: { x, y } }));
    setPressed(true);
    timers.current.push(setTimeout(() => setPressed(false), PRESS_MS));
  }

  function onTransitionEnd(id: string, event: React.TransitionEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || event.propertyName !== 'transform') return;
    setArrived((list) => (list.includes(id) ? list : [...list, id]));
    timers.current.push(
      setTimeout(() => setArrived((list) => list.filter((item) => item !== id)), ARRIVE_MS),
    );
  }

  const isTyping = typing && !holding && typed < text.length;
  const typedText = text.slice(0, typed);
  const status =
    variant === 'Idle'
      ? `${cursors.length} agents on the page · nobody moving`
      : typing
        ? `${findAgent(typingId).name} is ${isTyping ? 'typing' : 'pausing'}`
        : paused
          ? `${cursors.length} agents on the page · paused`
          : `${cursors.length} agents moving on the page`;

  return (
    <div className={cn('ui-agent ui-lc', className)} data-variant={variant}>
      <KitStyles />
      <style href="ui-live-cursors" precedence="ui-agent-block">
        {CSS}
      </style>
      <div
        className="ui-lc__canvas"
        ref={canvasRef}
        onPointerDown={onPointerDown}
        role="group"
        aria-label="A shared document with live agent cursors"
      >
        <div className="ui-lc__doc" aria-hidden="true">
          <div className="ui-lc__titlebar" />
          {BARS.map((bar, i) =>
            typing && i === TYPED_SLOT ? (
              <div key={i} className="ui-lc__slot" data-typed="">
                <span className="ui-lc__typed" data-typing={isTyping || undefined}>
                  <span ref={typedRef}>{typedText}</span>
                  <span className="ui-agent__caret" />
                </span>
              </div>
            ) : (
              <div key={i} className="ui-lc__slot" data-gap={i === 4 || undefined}>
                <span className="ui-lc__bar" style={{ '--bar': bar } as React.CSSProperties} />
              </div>
            ),
          )}
        </div>

        <div className="ui-lc__layer" aria-hidden="true">
          {cursors.map((cursor, k) => {
            const agent = findAgent(cursor.id);
            const parked = typing && cursor.id === typingId;
            const pos = parked
              ? { x: PAD + textWidth + 2, y: SLOT_TOP + TYPED_SLOT * 20 + 2 }
              : (positions[cursor.id] ?? { x: cursor.x, y: cursor.y });
            return (
              <div
                key={cursor.id}
                className="ui-lc__cursor"
                style={
                  {
                    transform: `translate(${pos.x}px, ${pos.y}px)`,
                    '--agent': agent.color,
                    '--k': k,
                  } as React.CSSProperties
                }
                data-typing={parked && isTyping ? '' : undefined}
                data-press={k === 0 && pressed ? '' : undefined}
                data-arrive={arrived.includes(cursor.id) ? '' : undefined}
                onTransitionEnd={(event) => onTransitionEnd(cursor.id, event)}
              >
                <Icon.Cursor
                  className="ui-lc__arrow"
                  size={18}
                  fill={agent.color}
                  stroke="var(--ui-surface)"
                  strokeWidth={1.25}
                />
                <span className="ui-lc__pill">{parked && isTyping ? 'typing…' : agent.name}</span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="ui-lc__foot">
        <span className="ui-agent__meta" aria-live="polite">
          {status}
        </span>
        {variant === 'Gliding' && !reduced && (
          <Button
            tone="quiet"
            size="sm"
            className="ui-lc__pause"
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
          >
            {paused ? <Icon.Play size={14} /> : <Icon.Pause size={14} />}
            {paused ? 'Resume' : 'Pause'}
          </Button>
        )}
      </div>
    </div>
  );
}

export default LiveCursors;
