'use client';

import * as React from 'react';
import { Badge, Button, Icon, KitStyles, cn, useInterval, useReducedMotion } from './agent-kit';

/**
 * What a command printed, as the agent saw it. The header holds the command,
 * a badge that pulses while it runs and settles into its exit code, and a copy
 * button; the body is a 200px log in mono where each line rises in, the view
 * keeps up with the newest line, and the only colour is the pass or fail glyph.
 */

const CSS = `
.ui-to {
  --ui-to-fade: linear-gradient(#000 72%, transparent 98%);
  width: 100%; max-width: 520px;
}
.ui-to__card { background: var(--ui-surface); border-radius: var(--ui-radius-lg); box-shadow: var(--ui-shadow-card); overflow: hidden; }
.ui-to__head { display: flex; align-items: center; gap: 8px; height: 40px; padding: 0 8px 0 12px; box-shadow: 0 1px 0 var(--ui-line); }
.ui-to__head > svg { color: var(--ui-muted); }
.ui-to__cmd { flex: 1; min-width: 0; font-family: var(--ui-mono); font-size: 12.5px; line-height: 20px; letter-spacing: 0; color: var(--ui-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-to__slot { display: grid; flex: none; }
.ui-to__slot > * { grid-area: 1 / 1; animation: ui-fade 160ms ease both; }
.ui-to__copy svg { animation: ui-swap-in 300ms cubic-bezier(.2,0,0,1) both; }
.ui-to__log {
  position: relative; height: 200px; overflow-y: auto; overscroll-behavior: contain; padding: 10px 12px;
  font-family: var(--ui-mono); font-size: 12px; line-height: 18px; letter-spacing: 0; color: var(--ui-text);
}
.ui-to[data-live] .ui-to__log { mask: var(--ui-to-fade); -webkit-mask: var(--ui-to-fade); }
.ui-to__line { display: grid; grid-template-columns: 20px 1fr; column-gap: 10px; min-height: 18px; animation: ui-rise 220ms var(--ui-ease) both; }
.ui-to__num { color: var(--ui-placeholder); font-variant-numeric: tabular-nums; text-align: end; user-select: none; }
.ui-to__text { white-space: pre-wrap; overflow-wrap: anywhere; }
.ui-to__mark { display: inline-block; width: 1ch; margin-inline-end: 1ch; }
.ui-to__mark[data-mark="pass"] { color: var(--ui-success); }
.ui-to__mark[data-mark="fail"] { color: var(--ui-danger); }
.ui-to__line[data-dim] .ui-to__text { color: var(--ui-muted); }
.ui-to__line[data-strong] .ui-to__text { color: var(--ui-ink); }
@media (pointer: coarse) {
  .ui-to__head { height: 44px; }
}
@container (max-width: 440px) {
  .ui-to__line { grid-template-columns: 1fr; }
  .ui-to__num { display: none; }
}
`;

export type TerminalOutputVariant = 'Streaming' | 'Exited';

export interface TerminalLine {
  text: string;
  /** A pass or fail glyph before the text — the only colour in the body. */
  mark?: 'pass' | 'fail';
  /** Muted, for headers and chrome the runner prints. */
  dim?: boolean;
  /** Ink, for the summary. */
  strong?: boolean;
}

export interface TerminalOutputProps {
  variant?: TerminalOutputVariant;
  command?: string;
  lines?: TerminalLine[];
  exitCode?: number;
  /** Milliseconds between lines while streaming. */
  lineMs?: number;
  className?: string;
}

const DEFAULT_LINES: TerminalLine[] = [
  { text: '> lattice@2.4.1 test', dim: true },
  { text: '> vitest run lane-report', dim: true },
  { text: '' },
  { text: 'RUN  v2.1.4 ~/work/lattice', dim: true },
  { text: '' },
  { text: 'tests/lane-report.test.ts > builds a weekly lane report (12 ms)', mark: 'pass' },
  { text: 'tests/lane-report.test.ts > flags lanes over the SLA window (8 ms)', mark: 'pass' },
  { text: 'tests/lane-report.test.ts > keeps the grace window from config (31 ms)', mark: 'pass' },
  { text: 'tests/lane-report.test.ts > sorts breached lanes first (5 ms)', mark: 'pass' },
  { text: 'tests/lane-report.test.ts > omits empty lanes (3 ms)', mark: 'pass' },
  { text: '' },
  { text: 'Test Files  1 passed (1)', strong: true },
  { text: '     Tests  5 passed (5)', strong: true },
  { text: '  Start at  14:02:11' },
  { text: '  Duration  1.84s (transform 212ms, collect 96ms, tests 59ms)' },
];

export function TerminalOutput({
  variant = 'Streaming',
  command = 'npm test -- lane-report',
  lines = DEFAULT_LINES,
  exitCode = 0,
  lineMs = 180,
  className,
}: TerminalOutputProps) {
  const reduced = useReducedMotion();
  const [playing, setPlaying] = React.useState(variant === 'Streaming');
  const [count, setCount] = React.useState(variant === 'Streaming' ? 0 : lines.length);
  const [copied, setCopied] = React.useState(false);
  const log = React.useRef<HTMLDivElement>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const shown = playing && !reduced ? Math.min(count, lines.length) : lines.length;
  const running = playing && shown < lines.length;
  const exited = !running;

  useInterval(() => setCount((c) => c + 1), running && !reduced ? lineMs : null);

  // Keep the newest line in view.
  React.useEffect(() => {
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [shown]);

  function rerun() {
    setCount(0);
    setPlaying(true);
  }

  function copy() {
    navigator.clipboard?.writeText(command).catch(() => {});
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1200);
  }

  return (
    <div
      className={cn('ui-agent ui-to', className)}
      data-variant={variant}
      data-live={running || undefined}
      data-status={running ? 'running' : exitCode === 0 ? 'done' : 'failed'}
    >
      <KitStyles />
      <style href="ui-terminal-output" precedence="ui-agent-block">
        {CSS}
      </style>
      <div className="ui-to__card">
        <div className="ui-to__head">
          <Icon.Terminal />
          <span className="ui-to__cmd" title={command}>
            {command}
          </span>
          <span className="ui-to__slot" role="status" aria-live="polite">
            {running ? (
              <Badge key="running" status="running" dot>
                Running
              </Badge>
            ) : (
              <Badge key="exit" status={exitCode === 0 ? 'done' : 'failed'}>
                exit {exitCode}
              </Badge>
            )}
          </span>
          {exited && (
            <Button tone="quiet" size="sm" onClick={rerun}>
              <Icon.Refresh size={14} /> Rerun
            </Button>
          )}
          <Button
            tone="quiet"
            size="sm"
            icon
            className="ui-to__copy"
            aria-label={copied ? 'Copied' : 'Copy command'}
            onClick={copy}
          >
            {copied ? <Icon.Check key="check" size={14} /> : <Icon.Copy key="copy" size={14} />}
          </Button>
        </div>

        <div
          ref={log}
          className="ui-to__log"
          role="region"
          aria-label="Output"
          tabIndex={0}
          data-inset-focus=""
        >
          {lines.slice(0, shown).map((line, index) => (
            <div
              key={index}
              className="ui-to__line"
              data-dim={line.dim || undefined}
              data-strong={line.strong || undefined}
            >
              <span className="ui-to__num" aria-hidden="true">
                {index + 1}
              </span>
              <span className="ui-to__text">
                {line.mark && (
                  <span className="ui-to__mark" data-mark={line.mark}>
                    {line.mark === 'pass' ? '✓' : '✗'}
                  </span>
                )}
                {line.text}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default TerminalOutput;
