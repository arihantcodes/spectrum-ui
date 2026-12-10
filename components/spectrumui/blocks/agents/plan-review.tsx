'use client';

import * as React from 'react';
import {
  Button,
  CheckGlyph,
  Icon,
  KitStyles,
  PixelMark,
  cn,
  findAgent,
  useElapsed,
  useInterval,
} from './agent-kit';

/**
 * The plan an agent proposes before it starts, as a list you can prune.
 * Every step starts ticked; untick one and it is skipped, muted in place so
 * the list never changes height. Approving swaps the checkboxes for the
 * kit's step nodes — done check, pulsing active dot, pending dot — and the
 * footer becomes a running count with a Stop. No progress bar: the nodes
 * already are the progress.
 */

const CSS = `
.ui-pr { width: 100%; max-width: 520px; }
.ui-pr__card { padding: 14px 16px 16px; }
.ui-pr__head { display: flex; align-items: center; gap: 8px; min-height: 20px; }
.ui-pr__title { font-size: 14px; line-height: 20px; font-weight: 550; letter-spacing: -0.011em; color: var(--ui-ink); }
.ui-pr__title span { font-weight: 400; color: var(--ui-muted); font-variant-numeric: tabular-nums; }
.ui-pr__by { margin-inline-start: auto; font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); white-space: nowrap; }
.ui-pr__list { margin-top: 8px; display: flex; flex-direction: column; }
.ui-pr__row { display: grid; grid-template-columns: 16px 1fr; column-gap: 10px; min-height: 44px; padding: 4px 0; align-items: start; }
.ui-pr__node { display: grid; place-items: center; width: 16px; height: 20px; }
.ui-pr__box {
  display: grid; place-items: center; width: 16px; height: 16px; border-radius: var(--ui-radius-sm);
  background: var(--ui-surface); box-shadow: 0 0 0 1px var(--ui-line-strong); color: var(--ui-on-primary);
  transition: background-color 140ms ease, box-shadow 140ms ease;
}
.ui-pr__box[data-checked] { background: var(--ui-primary); box-shadow: 0 0 0 1px var(--ui-primary); }
.ui-pr__box .ui-agent__step-check { width: 12px; height: 12px; color: var(--ui-on-primary); }
.ui-pr__box .ui-agent__step-check path { animation-delay: 100ms; animation-duration: 240ms; }
.ui-pr__dot { width: 6px; height: 6px; border-radius: 50%; background: var(--ui-line-strong); transition: background-color 160ms ease, border-radius 220ms var(--ui-ease), opacity 160ms ease; }
.ui-pr__node[data-status="active"] .ui-pr__dot { border-radius: 2px; background: var(--agent, var(--ui-info)); animation: ui-pulse 1.2s ease-in-out infinite; }
.ui-pr__node[data-status="skipped"] .ui-pr__dot { opacity: .4; }
.ui-pr__node[data-status="failed"] .ui-pr__dot { background: var(--ui-danger); }
.ui-pr__body { min-width: 0; }
.ui-pr__label { display: block; color: var(--ui-ink); transition: color 160ms ease; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-pr__detail { display: block; margin-top: 0; font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: color 160ms ease; }
.ui-pr__row[data-skipped] .ui-pr__label { color: var(--ui-muted); }
.ui-pr__row[data-skipped] .ui-pr__detail { color: var(--ui-placeholder); }
.ui-pr__row[data-status="pending"] .ui-pr__label { color: var(--ui-muted); }
.ui-pr__input {
  display: block; width: 100%; height: 20px; padding: 0; border: 0; background: transparent; color: var(--ui-ink);
  box-shadow: 0 1px 0 var(--ui-line); outline: none; transition: box-shadow 140ms ease; border-radius: 0;
}
.ui-pr__input:focus { box-shadow: 0 1px 0 var(--ui-ink); }
.ui-pr__foot { display: flex; align-items: center; gap: 8px; height: 32px; margin-top: 12px; }
.ui-pr__foot[data-fresh] { animation: ui-rise 320ms var(--ui-ease) both; }
.ui-pr__count { margin-inline-start: auto; font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ui-pr__status { flex: 1; min-width: 0; color: var(--ui-muted); font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-pr__status b { font-weight: 500; color: var(--ui-ink); }

@media (pointer: coarse) {
  .ui-pr__box { position: relative; }
  .ui-pr__box::before { content: ""; position: absolute; inset: -10px; }
}
@container (max-width: 440px) {
  .ui-pr__by { display: none; }
  .ui-pr__count { display: none; }
  .ui-pr__label, .ui-pr__detail { white-space: normal; overflow-wrap: anywhere; }
}
@media (hover: hover) {
  .ui-pr__box:hover { box-shadow: 0 0 0 1px var(--ui-ink); }
  .ui-pr__input:hover { box-shadow: 0 1px 0 var(--ui-line-strong); }
}
`;

export type PlanReviewVariant = 'Review' | 'Approved';

export interface PlanStep {
  id: string;
  label: string;
  detail?: string;
}

export interface PlanReviewProps {
  agentId?: string;
  steps?: PlanStep[];
  /** Milliseconds per step once approved, for the demo. */
  stepMs?: number;
  variant?: PlanReviewVariant;
  onApprove?: (included: string[]) => void;
  onStop?: () => void;
  className?: string;
}

const DEFAULT_STEPS: PlanStep[] = [
  {
    id: 'read',
    label: 'Read the failing test and its fixture',
    detail: 'tests/lane-report.test.ts · expects a 24h cutoff',
  },
  {
    id: 'trace',
    label: 'Trace breachSection to where the window is set',
    detail: 'reports/weekly-lanes.ts → lib/sla.ts → config/sla.ts',
  },
  {
    id: 'fix',
    label: 'Read GRACE_HOURS from config instead of the literal',
    detail: 'lib/sla.ts · +4 −1',
  },
  {
    id: 'test',
    label: 'Update the test to use the configured window',
    detail: 'tests/lane-report.test.ts · +9 −1',
  },
  {
    id: 'suite',
    label: 'Run the suite and report',
    detail: '42 tests · about 20s',
  },
];

function mmss(ms: number) {
  const total = Math.floor(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function PlanReview({
  agentId = 'juniper',
  steps = DEFAULT_STEPS,
  stepMs = 2200,
  variant = 'Review',
  onApprove,
  onStop,
  className,
}: PlanReviewProps) {
  const agent = findAgent(agentId);
  const [phase, setPhase] = React.useState<'review' | 'approved'>(
    variant === 'Approved' ? 'approved' : 'review',
  );
  const [skipped, setSkipped] = React.useState<string[]>([]);
  const [editing, setEditing] = React.useState(false);
  const [labels, setLabels] = React.useState<Record<string, string>>({});
  const [footLeaving, setFootLeaving] = React.useState(false);
  // Index of the active step among the included steps; included.length = all done.
  const [cursor, setCursor] = React.useState(0);
  const [stopped, setStopped] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const included = steps.filter((step) => !skipped.includes(step.id));
  const running = phase === 'approved' && !stopped && cursor < included.length;
  const elapsed = useElapsed(running);
  useInterval(() => setCursor((c) => Math.min(c + 1, included.length)), running ? stepMs : null);

  const done = Math.min(cursor, included.length);
  const finished = phase === 'approved' && done === included.length;

  function toggle(id: string) {
    setSkipped((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
  }

  function approve() {
    if (editing || footLeaving) return;
    onApprove?.(included.map((step) => step.id));
    setFootLeaving(true);
    timer.current = setTimeout(() => {
      setCursor(0);
      setStopped(false);
      setPhase('approved');
      setFootLeaving(false);
    }, 280);
  }

  function stop() {
    setStopped(true);
    onStop?.();
  }

  function replay() {
    setStopped(false);
    setCursor(0);
  }

  function backToPlan() {
    setPhase('review');
    setStopped(false);
    setCursor(0);
  }

  function statusOf(step: PlanStep): 'done' | 'active' | 'pending' | 'skipped' {
    if (skipped.includes(step.id)) return 'skipped';
    const index = included.findIndex((s) => s.id === step.id);
    if (index < done) return 'done';
    if (index === done && running) return 'active';
    return 'pending';
  }

  return (
    <div
      className={cn('ui-agent ui-pr', className)}
      data-variant={variant}
      data-phase={phase}
      data-live={running || undefined}
      data-editing={editing || undefined}
      style={{ '--agent': agent.color } as React.CSSProperties}
    >
      <KitStyles />
      <style href="ui-plan-review" precedence="ui-agent-block">
        {CSS}
      </style>
      <div className="ui-agent__card ui-pr__card">
        <div className="ui-pr__head">
          <PixelMark id={agent.id} color={agent.color} working={running} />
          <h3 className="ui-pr__title">
            Plan <span>· {steps.length} steps</span>
          </h3>
          <span className="ui-pr__by">
            {phase === 'approved' ? `${agent.name} is running it` : `proposed by ${agent.name}`}
          </span>
        </div>

        <ol className="ui-pr__list">
          {steps.map((step) => {
            const isSkipped = skipped.includes(step.id);
            const status = statusOf(step);
            const label = labels[step.id] ?? step.label;
            return (
              <li
                key={step.id}
                className="ui-pr__row"
                data-skipped={isSkipped || undefined}
                data-status={phase === 'approved' ? status : undefined}
              >
                {phase === 'review' ? (
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={!isSkipped}
                    aria-label={label}
                    className="ui-pr__box"
                    data-checked={!isSkipped || undefined}
                    onClick={() => toggle(step.id)}
                  >
                    {!isSkipped && <CheckGlyph />}
                  </button>
                ) : (
                  <span className="ui-pr__node" data-status={status} aria-hidden="true">
                    {status === 'done' ? <CheckGlyph /> : <span className="ui-pr__dot" />}
                  </span>
                )}
                <span className="ui-pr__body">
                  {editing ? (
                    <input
                      className="ui-pr__input"
                      value={label}
                      aria-label={`Step ${step.id}`}
                      onChange={(event) =>
                        setLabels((map) => ({ ...map, [step.id]: event.target.value }))
                      }
                    />
                  ) : (
                    <span className="ui-pr__label">{label}</span>
                  )}
                  {step.detail && <span className="ui-pr__detail">{step.detail}</span>}
                </span>
              </li>
            );
          })}
        </ol>

        {phase === 'review' ? (
          <div className="ui-pr__foot" data-leaving={footLeaving || undefined}>
            <Button
              tone="primary"
              size="lg"
              onClick={approve}
              disabled={editing || included.length === 0}
            >
              Approve plan
            </Button>
            <Button tone="quiet" size="lg" onClick={() => setEditing((e) => !e)} on={editing}>
              {editing ? (
                <>
                  <Icon.Check size={14} /> Done
                </>
              ) : (
                <>
                  <Icon.Edit size={14} /> Edit
                </>
              )}
            </Button>
            <span className="ui-pr__count">
              {included.length} of {steps.length} steps
            </span>
          </div>
        ) : (
          <div className="ui-pr__foot" data-fresh>
            <span className="ui-pr__status" aria-live="polite">
              {stopped && !finished ? (
                <>
                  <b>Stopped</b> · {done} of {included.length} done · {mmss(elapsed)}
                </>
              ) : (
                <>
                  <b>
                    {done} of {included.length} done
                  </b>{' '}
                  · {mmss(elapsed)}
                </>
              )}
            </span>
            {running ? (
              <Button tone="quiet" onClick={stop}>
                <Icon.Stop size={14} /> Stop
              </Button>
            ) : (
              <>
                {variant === 'Review' && (
                  <Button tone="quiet" onClick={backToPlan}>
                    <Icon.ArrowLeft size={14} /> Plan
                  </Button>
                )}
                <Button tone="quiet" onClick={replay}>
                  <Icon.Refresh size={14} /> Replay
                </Button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default PlanReview;
