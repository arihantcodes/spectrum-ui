'use client';

import * as React from 'react';
import {
  Badge,
  Button,
  CheckGlyph,
  Icon,
  KitStyles,
  Spinner,
  cn,
  formatDuration,
  useElapsed,
} from './agent-kit';

/**
 * The tools an agent called, one row each: the name in mono, the first
 * argument as a hint, a status badge, how long it took. A row opens to show
 * every argument and what came back; a failed row shows the error in the
 * danger wash and offers a retry that really runs — spinner, ticking timer,
 * badge swapping in place when it lands.
 */

const CSS = `
.ui-tc { width: 100%; max-width: 480px; }
.ui-tc__card { background: var(--ui-surface); border-radius: var(--ui-radius-lg); box-shadow: var(--ui-shadow-card); padding: 4px; }
.ui-tc__row { position: relative; }
.ui-tc__row + .ui-tc__row::before { content: ""; position: absolute; top: 0; left: 8px; right: 8px; height: 1px; background: var(--ui-line); }
.ui-tc__head {
  display: flex; align-items: center; gap: 8px; width: 100%; height: 36px; padding: 0 8px;
  border-radius: var(--ui-radius); text-align: start; color: var(--ui-ink);
  transition: background-color 140ms ease;
}
.ui-tc__glyph { display: grid; place-items: center; width: 16px; height: 16px; flex: none; color: var(--ui-muted); }
.ui-tc__glyph[data-status="done"] { color: var(--ui-success); }
.ui-tc__glyph[data-status="failed"] { color: var(--ui-danger); }
.ui-tc__glyph .ui-agent__step-check { width: 14px; height: 14px; }
.ui-tc__glyph svg[data-x] { animation: ui-pop 460ms var(--ui-spring) both; }
.ui-tc__name { font-family: var(--ui-mono); font-size: 12.5px; line-height: 20px; font-weight: 500; letter-spacing: 0; color: var(--ui-ink); flex: none; }
.ui-tc__args { font-family: var(--ui-mono); font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-tc__slot { display: grid; flex: none; }
.ui-tc__slot > * { grid-area: 1 / 1; animation: ui-fade 160ms ease both; }
.ui-tc__time { min-width: 36px; text-align: end; font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); font-variant-numeric: tabular-nums; flex: none; }
.ui-tc__head .ui-agent__chevron { width: 14px; height: 14px; }
.ui-tc__panel { padding: 2px 8px 12px 32px; }
.ui-tc__kv { display: grid; grid-template-columns: max-content 1fr; column-gap: 12px; row-gap: 2px; margin: 0; font-family: var(--ui-mono); font-size: 12px; line-height: 18px; letter-spacing: 0; }
.ui-tc__kv dt { color: var(--ui-muted); }
.ui-tc__kv dd { margin: 0; color: var(--ui-ink); min-width: 0; overflow-wrap: anywhere; }
.ui-tc__result {
  margin-top: 8px; padding: 8px 10px; border-radius: calc(var(--ui-radius-lg) - 2px); background: var(--ui-subtle);
  font-family: var(--ui-mono); font-size: 12px; line-height: 18px; letter-spacing: 0; color: var(--ui-text);
  white-space: pre-wrap; overflow-wrap: anywhere; font-variant-numeric: tabular-nums;
}
.ui-tc__result[data-status="failed"] { background: var(--ui-danger-soft); color: var(--ui-danger); }
.ui-tc__result[data-status="running"] { color: var(--ui-muted); }
.ui-tc__foot { display: flex; align-items: center; gap: 8px; height: 24px; margin-top: 8px; font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); font-variant-numeric: tabular-nums; }
.ui-tc__foot .ui-agent__btn { margin-inline-start: auto; }
@media (pointer: coarse) {
  .ui-tc__head { height: 40px; }
}
@container (max-width: 400px) {
  .ui-tc__args { display: none; }
  .ui-tc__panel { padding-inline-start: 8px; }
}
@media (hover: hover) {
  .ui-tc__head:hover { background: var(--ui-subtle); }
}
`;

export type ToolCallVariant = 'Collapsed' | 'Expanded' | 'Errored';
export type ToolCallStatus = 'running' | 'done' | 'failed';

export interface ToolCallItem {
  id: string;
  tool: string;
  args: Record<string, string>;
  status: ToolCallStatus;
  durationMs: number;
  result: string;
  /** Shown instead of `result` while the call is failed. */
  error?: string;
}

export interface ToolCallProps {
  variant?: ToolCallVariant;
  calls?: ToolCallItem[];
  /** Milliseconds a retry takes in the demo. */
  retryMs?: number;
  onRetry?: (id: string) => void;
  className?: string;
}

const DEFAULT_CALLS: ToolCallItem[] = [
  {
    id: 'read',
    tool: 'read_file',
    args: { path: 'reports/weekly-lanes.ts' },
    status: 'done',
    durationMs: 320,
    result:
      'export function buildLaneReport(lanes: Lane[], week: Week) {\n  const grace = GRACE_HOURS;\n  return lanes.map((lane) => breachSection(lane, week, grace));\n}',
  },
  {
    id: 'grep',
    tool: 'grep',
    args: { pattern: 'breachSection', path: 'lib/' },
    status: 'done',
    durationMs: 840,
    result:
      'lib/sla.ts:42:export function breachSection(\nlib/sla.ts:58:  // breachSection assumes GRACE in hours\nreports/weekly-lanes.ts:17:    breachSection(lane, week, grace)',
  },
  {
    id: 'tests',
    tool: 'run_tests',
    args: { filter: 'lane-report', reporter: 'dot' },
    status: 'done',
    durationMs: 4180,
    result: ' Test Files  1 passed (1)\n      Tests  5 passed (5)\n   Duration  1.84s',
    error:
      'FAIL tests/lane-report.test.ts > keeps the grace window from config\nAssertionError: expected 48 to be 24\n  at tests/lane-report.test.ts:31:28',
  },
  {
    id: 'diff',
    tool: 'git_diff',
    args: { paths: 'tests/lane-report.test.ts' },
    status: 'done',
    durationMs: 210,
    result:
      '@@ -29,3 +29,3 @@\n-  expect(section.graceHours).toBe(24);\n+  expect(section.graceHours).toBe(GRACE_HOURS);',
  },
];

const BADGE: Record<ToolCallStatus, string> = {
  running: 'Running',
  done: 'Done',
  failed: 'Failed',
};

function summary(args: Record<string, string>) {
  const [key, value] = Object.entries(args)[0] ?? [];
  return key ? `${key}="${value}"` : '';
}

interface RowProps {
  call: ToolCallItem;
  open: boolean;
  onToggle: () => void;
  retryMs: number;
  onRetry?: (id: string) => void;
}

/** Each row owns its status so only the retried row's timer ticks. */
function Row({ call, open, onToggle, retryMs, onRetry }: RowProps) {
  const [status, setStatus] = React.useState<ToolCallStatus>(call.status);
  const [durationMs, setDurationMs] = React.useState(call.durationMs);
  const elapsed = useElapsed(status === 'running');
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const panelId = React.useId();

  function retry() {
    if (status === 'running') return;
    onRetry?.(call.id);
    const started = Date.now();
    setStatus('running');
    timer.current = setTimeout(() => {
      setDurationMs(Date.now() - started);
      setStatus('done');
    }, retryMs);
  }

  const failed = status === 'failed';
  const running = status === 'running';

  return (
    <li className="ui-tc__row" data-status={status} data-open={open || undefined}>
      <button
        type="button"
        className="ui-tc__head"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
      >
        <span className="ui-tc__glyph" data-status={status} aria-hidden="true">
          {running ? (
            <Spinner />
          ) : failed ? (
            <Icon.X size={14} strokeWidth={1.75} data-x="" />
          ) : (
            <CheckGlyph key={durationMs} />
          )}
        </span>
        <span className="ui-tc__name">{call.tool}</span>
        <span className="ui-tc__args">{summary(call.args)}</span>
        <span className="ui-tc__slot">
          <Badge key={status} status={status} dot={running}>
            {BADGE[status]}
          </Badge>
        </span>
        <span className="ui-tc__time">{formatDuration(running ? elapsed : durationMs)}</span>
        <Icon.ChevronDown className="ui-agent__chevron" data-open={open || undefined} />
      </button>

      <div
        id={panelId}
        className="ui-agent__collapse"
        data-open={open || undefined}
        aria-hidden={!open}
      >
        <div>
          <div className="ui-tc__panel">
            <dl className="ui-tc__kv">
              {Object.entries(call.args).map(([key, value]) => (
                <React.Fragment key={key}>
                  <dt>{key}</dt>
                  <dd>{value}</dd>
                </React.Fragment>
              ))}
            </dl>
            <div className="ui-tc__result" data-status={status} role="status" aria-live="polite">
              {running
                ? `Running ${call.tool}…`
                : failed
                  ? (call.error ?? call.result)
                  : call.result}
            </div>
            {(failed || call.error) && (
              <div className="ui-tc__foot">
                <span>
                  {running
                    ? 'Retrying'
                    : failed
                      ? `Exit code 1 · ${formatDuration(durationMs)}`
                      : `Passed on retry · ${formatDuration(durationMs)}`}
                </span>
                <Button tone="secondary" size="sm" onClick={retry} disabled={running}>
                  <Icon.Refresh size={14} />
                  {failed ? 'Retry' : 'Run again'}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}

export function ToolCall({
  variant = 'Collapsed',
  calls = DEFAULT_CALLS,
  retryMs = 1400,
  onRetry,
  className,
}: ToolCallProps) {
  const resolved = React.useMemo(
    () =>
      calls.map((call, index) =>
        variant === 'Errored' && index === 2 ? { ...call, status: 'failed' as const } : call,
      ),
    [calls, variant],
  );
  const [open, setOpen] = React.useState<string[]>(() =>
    variant === 'Expanded'
      ? [calls[1]?.id].filter(Boolean)
      : variant === 'Errored'
        ? [calls[2]?.id].filter(Boolean)
        : [],
  );

  function toggle(id: string) {
    setOpen((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));
  }

  return (
    <div className={cn('ui-agent ui-tc', className)} data-variant={variant}>
      <KitStyles />
      <style href="ui-tool-call" precedence="ui-agent-block">
        {CSS}
      </style>
      <ol className="ui-tc__card">
        {resolved.map((call) => (
          <Row
            key={`${variant}-${call.id}`}
            call={call}
            open={open.includes(call.id)}
            onToggle={() => toggle(call.id)}
            retryMs={retryMs}
            onRetry={onRetry}
          />
        ))}
      </ol>
    </div>
  );
}

export default ToolCall;
