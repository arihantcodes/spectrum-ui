'use client';

import * as React from 'react';
import {
  Button,
  Icon,
  KitStyles,
  PixelMark,
  ShimmerText,
  Steps,
  cn,
  findAgent,
  formatDuration,
  useElapsed,
  useInterval,
  useReducedMotion,
  type Step,
} from './agent-kit';

/**
 * The signature thinking surface: a rolling label while the agent works, and a
 * step list where each step rises in, the rail grows from the top, the active
 * dot pulses and a finished step's check pops and draws itself.
 *
 * `Live` advances through the steps on a timer so the motion can be read;
 * `Done` is the state it settles into; `Compact` drops the details for a
 * sidebar or a message gutter.
 */

const CSS = `
.ui-ts { width: 100%; max-width: 480px; }
.ui-ts__card { padding: 12px 16px 14px; }
.ui-ts__head {
  display: flex; align-items: center; gap: 8px; width: 100%; height: 28px; margin: 0 -6px; padding: 0 6px;
  border-radius: var(--ui-radius); text-align: start; color: var(--ui-ink);
  transition: background-color 140ms ease;
}
.ui-ts__label { font-weight: 500; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-ts__count { color: var(--ui-muted); font-weight: 400; font-variant-numeric: tabular-nums; }
.ui-ts__time { margin-inline-start: auto; font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); font-variant-numeric: tabular-nums; flex: none; }
.ui-ts__body { padding-top: 10px; }
.ui-ts__foot { display: flex; align-items: center; gap: 8px; margin-top: 10px; padding-top: 10px; box-shadow: 0 -1px 0 var(--ui-line); }
.ui-ts__foot-text { font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); }
.ui-ts__foot .ui-agent__btn { margin-inline-start: auto; }
.ui-ts[data-variant="Compact"] .ui-ts__card { padding: 8px 12px 10px; }
.ui-ts[data-variant="Compact"] .ui-ts__body { padding-top: 6px; }
.ui-ts[data-variant="Compact"] .ui-agent__step-body { padding-bottom: 4px; }
@container (max-width: 400px) {
  .ui-ts__time { display: none; }
}
@media (hover: hover) {
  .ui-ts__head:hover { background: var(--ui-subtle); }
}
`;

export type ThinkingStepsVariant = 'Live' | 'Done' | 'Compact';

export interface ThinkingStepsProps {
  /** Steps in order. In `Live`, every step may start `pending` and be advanced by the block. */
  steps?: Step[];
  /** Labels the header rolls through while thinking. */
  labels?: string[];
  agentId?: string;
  /** Milliseconds per step in the live demo. */
  stepMs?: number;
  variant?: ThinkingStepsVariant;
  defaultOpen?: boolean;
  onStop?: () => void;
  className?: string;
}

const DEFAULT_STEPS: Step[] = [
  {
    id: 'read',
    label: 'Reading the failing test',
    detail: 'tests/lane-report.test.ts · 3 assertions, 1 failing',
    status: 'pending',
    durationMs: 640,
  },
  {
    id: 'trace',
    label: 'Tracing breachSection through the report builder',
    detail: 'reports/weekly-lanes.ts → lib/sla.ts',
    status: 'pending',
    durationMs: 1820,
  },
  {
    id: 'grace',
    label: 'Checking how GRACE is set in staging',
    detail: 'config/sla.ts · 48h, not the 24h the test expects',
    status: 'pending',
    durationMs: 910,
  },
  {
    id: 'fix',
    label: 'Drafting a fix that keeps the grace window',
    detail: '+4 −1 across two files',
    status: 'pending',
    durationMs: 2260,
  },
  {
    id: 'suite',
    label: 'Running the suite again',
    detail: '42 tests',
    status: 'pending',
    durationMs: 1180,
  },
];

const DEFAULT_LABELS = [
  'Thinking',
  'Reading the test',
  'Tracing the call',
  'Drafting a fix',
  'Verifying',
];

export function ThinkingSteps({
  steps = DEFAULT_STEPS,
  labels = DEFAULT_LABELS,
  agentId = 'juniper',
  stepMs = 1500,
  variant = 'Live',
  defaultOpen = true,
  onStop,
  className,
}: ThinkingStepsProps) {
  const agent = findAgent(agentId);
  const reduced = useReducedMotion();
  const live = variant === 'Live';
  const [open, setOpen] = React.useState(defaultOpen);
  // Index of the step currently active. steps.length means every step is done.
  const [cursor, setCursor] = React.useState(live ? 0 : steps.length);
  const [stopped, setStopped] = React.useState(false);
  const running = live && !stopped && cursor < steps.length;
  const elapsed = useElapsed(running);

  useInterval(() => setCursor((c) => Math.min(c + 1, steps.length)), running ? stepMs : null);

  const resolved: Step[] = steps.map((step, index) => ({
    ...step,
    status: live
      ? index < cursor
        ? 'done'
        : index === cursor && !stopped
          ? 'active'
          : stopped && index === cursor
            ? 'failed'
            : 'pending'
      : 'done',
    durationMs: live ? (index < cursor ? step.durationMs : undefined) : step.durationMs,
  }));

  const total = live ? elapsed : steps.reduce((sum, step) => sum + (step.durationMs ?? 0), 0);
  const doneCount = resolved.filter((step) => step.status === 'done').length;
  const label = running ? labels[Math.min(cursor, labels.length - 1)] : null;
  const panelId = React.useId();

  function stop() {
    setStopped(true);
    onStop?.();
  }

  function replay() {
    setStopped(false);
    setCursor(0);
  }

  return (
    <div
      className={cn('ui-agent ui-ts', className)}
      data-variant={variant}
      data-live={running || undefined}
    >
      <KitStyles />
      <style href="ui-thinking-steps" precedence="ui-agent-block">
        {CSS}
      </style>
      <div className="ui-agent__card ui-ts__card">
        <button
          type="button"
          className="ui-ts__head"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls={panelId}
        >
          <PixelMark id={agent.id} color={agent.color} working={running} />
          <span className="ui-ts__label" aria-live="polite">
            {running && label ? (
              <ShimmerText text={`${label}…`} />
            ) : stopped ? (
              <>
                Stopped{' '}
                <span className="ui-ts__count">
                  · {doneCount} of {steps.length} steps
                </span>
              </>
            ) : (
              <>
                Thought for {formatDuration(total)}{' '}
                <span className="ui-ts__count">· {steps.length} steps</span>
              </>
            )}
          </span>
          {running && <span className="ui-ts__time">{formatDuration(elapsed)}</span>}
          <Icon.ChevronDown className="ui-agent__chevron" data-open={open || undefined} />
        </button>

        <div
          className="ui-agent__collapse"
          data-open={open || undefined}
          id={panelId}
          aria-hidden={!open}
        >
          <div>
            <div className="ui-ts__body">
              <Steps steps={resolved} compact={variant === 'Compact'} color={agent.color} />
            </div>
            {live && (
              <div className="ui-ts__foot">
                <span className="ui-ts__foot-text">
                  {running
                    ? `${agent.name} is working · ${doneCount} of ${steps.length} done`
                    : stopped
                      ? `${agent.name} stopped at your request`
                      : `${agent.name} finished in ${formatDuration(total)}`}
                </span>
                {running ? (
                  <Button tone="quiet" size="sm" onClick={stop}>
                    <Icon.Stop size={14} /> Stop
                  </Button>
                ) : (
                  <Button tone="quiet" size="sm" onClick={replay}>
                    <Icon.Refresh size={14} /> Replay
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ThinkingSteps;
