'use client';

import * as React from 'react';
import {
  Badge,
  Button,
  CheckGlyph,
  Icon,
  KitStyles,
  PixelMark,
  cn,
  findAgent,
  formatCost,
  formatDuration,
  formatTokens,
  useElapsed,
  useInterval,
  type StepStatus,
} from './agent-kit';

/**
 * One run of one agent on one task, as a card. The header says who and what,
 * the badge says where it is, the step list says how far, and the footer keeps
 * the receipt — elapsed, tokens, cost — in quiet tabular figures with the one
 * action that makes sense right now: Stop while it works, Approve or Deny when
 * it is waiting on you, Open run once it is done, Retry once it failed.
 *
 * Every state renders the same four rows and the same footer, so switching
 * between them moves nothing. The step list is built from the kit's step
 * classes rather than `Steps` because the waiting row needs buttons inline.
 */

const CSS = `
.ui-run { width: 100%; max-width: 520px; }
.ui-run__card { padding: 14px 16px 12px; }
.ui-run__head { display: flex; align-items: center; gap: 8px; min-height: 20px; }
.ui-run__who { font-weight: 500; color: var(--ui-ink); flex: none; }
.ui-run__title { color: var(--ui-text); min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-run__head .ui-agent__badge { margin-inline-start: auto; }
.ui-run__body { margin-top: 12px; }
.ui-run__code { font-family: var(--ui-mono); font-size: 12.5px; letter-spacing: 0; color: var(--ui-ink); }
.ui-run__ask-actions { display: flex; align-items: center; gap: 4px; margin: -2px 0 -2px auto; flex: none; }
.ui-run .ui-agent__step[data-status="ask"] .ui-agent__step-dot { border-radius: 2px; background: var(--ui-warning); }
.ui-run .ui-agent__step[data-status="failed"] .ui-agent__step-label { color: var(--ui-ink); }
.ui-run .ui-agent__step-detail[data-tone="danger"] { color: var(--ui-danger); }
.ui-run .ui-agent__step-detail[data-tone="wait"] { font-variant-numeric: tabular-nums; }
.ui-run__foot { display: flex; align-items: center; gap: 8px; margin-top: 12px; padding-top: 10px; box-shadow: 0 -1px 0 var(--ui-line); }
.ui-run__stats { display: flex; align-items: center; gap: 8px; min-width: 0; font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ui-run__dot { width: 2px; height: 2px; border-radius: 50%; background: var(--ui-muted); opacity: .6; flex: none; }
.ui-run__foot .ui-agent__btn { margin-inline-start: auto; }
@container (max-width: 440px) {
  .ui-run__title { display: none; }
  .ui-run__stats span:nth-child(n + 4) { display: none; }
  .ui-run .ui-agent__step[data-status="ask"] .ui-agent__step-label { display: none; }
}
`;

export type AgentRunVariant = 'Running' | 'Needs you' | 'Done' | 'Failed';
export type AgentRunStatus = 'running' | 'needs-you' | 'done' | 'failed' | 'stopped';

export interface RunStep {
  id: string;
  label: string;
  detail: string;
  durationMs: number;
  /** A command the step wants to run; shown with Approve / Deny while waiting. */
  ask?: string;
  /** One-line reason shown when this step fails. */
  failReason?: string;
}

export interface AgentRunProps {
  agentId?: string;
  task?: string;
  steps?: RunStep[];
  variant?: AgentRunVariant;
  /** Milliseconds per step while the run advances. */
  stepMs?: number;
  elapsedMs?: number;
  tokens?: number;
  cost?: number;
  onStop?: () => void;
  onApprove?: () => void;
  onDeny?: () => void;
  onRetry?: () => void;
  onOpen?: () => void;
  className?: string;
}

const DEFAULT_STEPS: RunStep[] = [
  {
    id: 'read',
    label: 'Read the failing test',
    detail: 'tests/lane-report.test.ts · 1 of 3 assertions failing',
    durationMs: 640,
  },
  {
    id: 'fix',
    label: 'Fix the grace window in lib/sla.ts',
    detail: '+4 −1 · keeps the 48h staging grace',
    durationMs: 2260,
  },
  {
    id: 'build',
    label: 'Build and run the suite',
    detail: 'npm run build · 42 tests',
    durationMs: 4120,
    ask: 'npm run build',
    failReason: 'Build failed · TS2345 in lib/sla.ts:41',
  },
  {
    id: 'pr',
    label: 'Open a pull request',
    detail: 'fix/lane-report → main',
    durationMs: 1180,
  },
];

const FIXTURE: Record<
  AgentRunVariant,
  { status: AgentRunStatus; cursor: number; elapsedMs: number; tokens: number; cost: number }
> = {
  Running: { status: 'running', cursor: 2, elapsedMs: 24_000, tokens: 9_800, cost: 0.021 },
  'Needs you': { status: 'needs-you', cursor: 2, elapsedMs: 24_000, tokens: 9_800, cost: 0.021 },
  Done: { status: 'done', cursor: 4, elapsedMs: 112_000, tokens: 18_400, cost: 0.0412 },
  Failed: { status: 'failed', cursor: 2, elapsedMs: 38_000, tokens: 11_200, cost: 0.025 },
};

const BADGE: Record<
  AgentRunStatus,
  { status: 'running' | 'needs-you' | 'done' | 'failed' | 'neutral'; label: string }
> = {
  running: { status: 'running', label: 'Running' },
  'needs-you': { status: 'needs-you', label: 'Needs you' },
  done: { status: 'done', label: 'Done' },
  failed: { status: 'failed', label: 'Failed' },
  stopped: { status: 'neutral', label: 'Stopped' },
};

export function AgentRun({
  agentId = 'juniper',
  task = 'Fix the failing lane-report test',
  steps = DEFAULT_STEPS,
  variant = 'Running',
  stepMs = 3200,
  elapsedMs,
  tokens,
  cost,
  onStop,
  onApprove,
  onDeny,
  onRetry,
  onOpen,
  className,
}: AgentRunProps) {
  const agent = findAgent(agentId);
  const fixture = FIXTURE[variant];
  const [status, setStatus] = React.useState<AgentRunStatus>(fixture.status);
  const [cursor, setCursor] = React.useState(fixture.cursor);
  // Why the current step is not moving: a real error, a denied ask, or Stop.
  const [cause, setCause] = React.useState<'error' | 'denied' | 'stopped'>('error');
  const [seen, setSeen] = React.useState(variant);
  // A new variant resets the machine during render, the sanctioned way to
  // derive state from a prop without an extra effect pass.
  if (variant !== seen) {
    setSeen(variant);
    setStatus(fixture.status);
    setCursor(fixture.cursor);
    setCause('error');
  }

  const running = status === 'running';
  const elapsed = useElapsed(running, elapsedMs ?? fixture.elapsedMs);
  const waited = useElapsed(status === 'needs-you');

  useInterval(
    () => {
      if (cursor + 1 >= steps.length) {
        setCursor(steps.length);
        setStatus('done');
      } else {
        setCursor(cursor + 1);
      }
    },
    running ? stepMs : null,
  );

  function stop() {
    setStatus('stopped');
    setCause('stopped');
    onStop?.();
  }
  function approve() {
    setStatus('running');
    onApprove?.();
  }
  function deny() {
    setStatus('failed');
    setCause('denied');
    onDeny?.();
  }
  function retry() {
    setStatus('running');
    setCause('error');
    onRetry?.();
  }

  function statusOf(index: number): StepStatus | 'ask' {
    if (index < cursor) return 'done';
    if (index > cursor) return 'pending';
    if (status === 'running') return 'active';
    if (status === 'needs-you') return 'ask';
    if (status === 'failed' || status === 'stopped') return 'failed';
    return 'done';
  }

  function detailOf(step: RunStep, state: StepStatus | 'ask') {
    if (state === 'ask') return `Waiting for you · ${formatDuration(waited)}`;
    if (state === 'failed') {
      if (cause === 'stopped') return 'Stopped by you';
      if (cause === 'denied') return `Denied · ${step.ask ?? 'the step'} was not run`;
      return step.failReason ?? 'Failed';
    }
    return step.detail;
  }

  const badge = BADGE[status];
  const doneCount = Math.min(cursor, steps.length);

  return (
    <div className={cn('ui-agent ui-run', className)} data-variant={variant} data-status={status}>
      <KitStyles />
      <style href="ui-agent-run" precedence="ui-agent-block">
        {CSS}
      </style>
      <div className="ui-agent__card ui-run__card">
        <div className="ui-run__head">
          <PixelMark id={agent.id} color={agent.color} working={running} />
          <span className="ui-run__who">{agent.name}</span>
          <span className="ui-run__title">{task}</span>
          <Badge status={badge.status} dot={status === 'running' || status === 'needs-you'}>
            {badge.label}
          </Badge>
        </div>

        <ol
          className="ui-agent__steps ui-run__body"
          style={{ '--agent': agent.color } as React.CSSProperties}
          aria-label={`${doneCount} of ${steps.length} steps done`}
        >
          {steps.map((step, index) => {
            const state = statusOf(index);
            return (
              <li
                key={step.id}
                className="ui-agent__step"
                data-status={state}
                style={{ '--i': index } as React.CSSProperties}
              >
                <span className="ui-agent__step-spine">
                  <span className="ui-agent__step-node">
                    {state === 'done' ? (
                      <CheckGlyph />
                    ) : (
                      <span className="ui-agent__step-dot" aria-hidden="true" />
                    )}
                  </span>
                  {index < steps.length - 1 && (
                    <span className="ui-agent__step-rail" aria-hidden="true" />
                  )}
                </span>
                <span className="ui-agent__step-body">
                  <span className="ui-agent__step-row">
                    <span className="ui-agent__step-label ui-agent__truncate">
                      {state === 'ask' ? (
                        <>
                          Wants to run <code className="ui-run__code">{step.ask}</code>
                        </>
                      ) : (
                        step.label
                      )}
                    </span>
                    {state === 'ask' ? (
                      <span className="ui-run__ask-actions">
                        <Button tone="quiet" size="sm" onClick={deny}>
                          Deny
                        </Button>
                        <Button tone="primary" size="sm" onClick={approve}>
                          Approve
                        </Button>
                      </span>
                    ) : (
                      state === 'done' && (
                        <span className="ui-agent__step-time">
                          {formatDuration(step.durationMs)}
                        </span>
                      )
                    )}
                  </span>
                  <span
                    className="ui-agent__step-detail"
                    data-tone={
                      state === 'failed' && cause === 'error'
                        ? 'danger'
                        : state === 'ask'
                          ? 'wait'
                          : undefined
                    }
                    aria-live={state === 'ask' ? 'polite' : undefined}
                  >
                    {detailOf(step, state)}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>

        <div className="ui-run__foot">
          <span className="ui-run__stats">
            <span>{formatDuration(elapsed)}</span>
            <span className="ui-run__dot" aria-hidden="true" />
            <span>{formatTokens(tokens ?? fixture.tokens)} tokens</span>
            <span className="ui-run__dot" aria-hidden="true" />
            <span>{formatCost(cost ?? fixture.cost)}</span>
          </span>
          {status === 'running' || status === 'needs-you' ? (
            <Button tone="quiet" onClick={stop}>
              <Icon.Stop size={14} /> Stop
            </Button>
          ) : status === 'done' ? (
            <Button tone="secondary" onClick={onOpen}>
              Open run <Icon.ArrowRight size={14} />
            </Button>
          ) : (
            <Button tone="secondary" onClick={retry}>
              <Icon.Refresh size={14} /> Retry
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export default AgentRun;
