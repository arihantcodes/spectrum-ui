'use client';

import * as React from 'react';
import {
  Button,
  Icon,
  KitStyles,
  PixelMark,
  ShimmerText,
  cn,
  findAgent,
  formatDuration,
  useElapsed,
  useInterval,
  useReducedMotion,
} from './agent-kit';

/**
 * The one-line answer to "is it doing anything?". The pixel mark twinkles, the
 * label shimmers and rolls through what the agent is actually doing, and the
 * timer counts in tabular figures. Labels swap in place through a short
 * crossfade — two layers in one grid cell — so the row never changes height.
 *
 * `Detail` adds a mono line under the label for the file or tool in hand.
 * `Inline` is the 24px chip for a message row, with no card around it.
 */

const CSS = `
.ui-ss { width: 100%; max-width: 440px; }
.ui-ss__card { padding: 10px 12px 10px 16px; }
.ui-ss__row { display: flex; align-items: center; gap: 8px; height: 24px; }
.ui-ss__stack { display: grid; flex: 1; min-width: 0; height: 20px; }
.ui-ss__word {
  grid-area: 1 / 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  color: var(--ui-ink); font-weight: 500; animation: ui-fade 220ms ease both;
}
.ui-ss__word[data-out] { opacity: 0; color: var(--ui-muted); animation: ui-fade 180ms ease reverse both; pointer-events: none; }
.ui-ss__time { font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); font-variant-numeric: tabular-nums; flex: none; }
.ui-ss__meta { display: grid; height: 16px; margin: 2px 0 0 24px; }
.ui-ss__meta-line {
  grid-area: 1 / 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  font-family: var(--ui-mono); font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted);
  animation: ui-fade 220ms ease both;
}
.ui-ss__meta-line[data-out] { opacity: 0; animation: ui-fade 180ms ease reverse both; pointer-events: none; }
.ui-ss__chip {
  display: inline-flex; align-items: center; gap: 6px; height: 24px; max-width: 100%; padding: 0 0 0 8px;
  border-radius: var(--ui-radius-sm); background: var(--ui-subtle);
}
.ui-ss__chip .ui-ss__stack { flex: 0 1 auto; }
.ui-ss__chip .ui-ss__word { font-size: 12px; line-height: 20px; letter-spacing: 0; }
@container (max-width: 380px) {
  .ui-ss__time { display: none; }
}
`;

export type ShimmerStatusVariant = 'Label' | 'Detail' | 'Inline';

export interface ShimmerStatusProps {
  /** Labels the line rolls through, in order, looping. */
  labels?: string[];
  /** One mono detail per label — the file or tool in hand — for `Detail`. */
  details?: string[];
  agentId?: string;
  /** Milliseconds each label stays. */
  intervalMs?: number;
  variant?: ShimmerStatusVariant;
  onStop?: () => void;
  className?: string;
}

const DEFAULT_LABELS = ['Thinking', 'Reading lane-report.ts', 'Running 42 tests', 'Writing a fix'];

const DEFAULT_DETAILS = [
  'lattice · 1 of 3 assertions failing',
  'read_file · src/reports/lane-report.ts',
  'run_tests · vitest --run',
  'edit_file · src/lib/sla.ts +4 −1',
];

export function ShimmerStatus({
  labels = DEFAULT_LABELS,
  details = DEFAULT_DETAILS,
  agentId = 'juniper',
  intervalMs = 1800,
  variant = 'Label',
  onStop,
  className,
}: ShimmerStatusProps) {
  const agent = findAgent(agentId);
  const reduced = useReducedMotion();
  const [running, setRunning] = React.useState(true);
  // `prev` is the label fading out; `tick` keys the layers so each swap animates.
  const [roll, setRoll] = React.useState({ index: 0, prev: -1, tick: 0 });
  const elapsed = useElapsed(running);

  useInterval(
    () =>
      setRoll((r) => ({
        index: (r.index + 1) % labels.length,
        prev: r.index,
        tick: r.tick + 1,
      })),
    running ? intervalMs : null,
  );

  function stop() {
    setRunning(false);
    setRoll((r) => ({ ...r, prev: r.index, tick: r.tick + 1 }));
    onStop?.();
  }

  function replay() {
    setRunning(true);
    setRoll((r) => ({ index: 0, prev: -1, tick: r.tick + 1 }));
  }

  const showOut = !reduced && roll.prev >= 0;
  const inline = variant === 'Inline';
  const label = running ? (
    <ShimmerText text={`${labels[roll.index]}…`} />
  ) : (
    <>
      Stopped <span className="ui-ss__time">· {formatDuration(elapsed)}</span>
    </>
  );

  const stack = (
    <span className="ui-ss__stack" aria-live="polite">
      {showOut && (
        <span key={`out-${roll.tick}`} className="ui-ss__word" data-out="" aria-hidden="true">
          {labels[roll.prev]}…
        </span>
      )}
      <span key={`in-${roll.tick}`} className="ui-ss__word">
        {label}
      </span>
    </span>
  );

  const control = running ? (
    <Button
      tone="quiet"
      size="sm"
      icon={inline}
      onClick={stop}
      aria-label={inline ? 'Stop' : undefined}
    >
      <Icon.Stop size={14} />
      {!inline && 'Stop'}
    </Button>
  ) : (
    <Button
      tone="quiet"
      size="sm"
      icon={inline}
      onClick={replay}
      aria-label={inline ? 'Replay' : undefined}
    >
      <Icon.Refresh size={14} />
      {!inline && 'Replay'}
    </Button>
  );

  return (
    <div
      className={cn('ui-agent ui-ss', className)}
      data-variant={variant}
      data-live={running || undefined}
    >
      <KitStyles />
      <style href="ui-shimmer-status" precedence="ui-agent-block">
        {CSS}
      </style>
      {inline ? (
        <span className="ui-ss__chip">
          <PixelMark id={agent.id} color={agent.color} working={running} />
          {stack}
          {control}
        </span>
      ) : (
        <div className="ui-agent__card ui-ss__card">
          <div className="ui-ss__row">
            <PixelMark id={agent.id} color={agent.color} working={running} />
            {stack}
            {running && <span className="ui-ss__time">{formatDuration(elapsed)}</span>}
            {control}
          </div>
          {variant === 'Detail' && (
            <div className="ui-ss__meta">
              {showOut && (
                <span
                  key={`out-${roll.tick}`}
                  className="ui-ss__meta-line"
                  data-out=""
                  aria-hidden="true"
                >
                  {details[roll.prev] ?? ''}
                </span>
              )}
              <span key={`in-${roll.tick}`} className="ui-ss__meta-line">
                {running ? (details[roll.index] ?? '') : `${agent.name} stopped at your request`}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ShimmerStatus;
