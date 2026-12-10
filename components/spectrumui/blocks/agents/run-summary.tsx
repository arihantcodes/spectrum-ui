'use client';

import * as React from 'react';
import {
  Badge,
  Button,
  Collapse,
  Icon,
  KitStyles,
  cn,
  formatCost,
  formatDuration,
  formatTokens,
} from './agent-kit';

/**
 * The receipt of a finished run. Four figures — duration, steps, tokens in and
 * out, cost — in tabular numerals, then the files the run touched with their
 * line counts kept grey, because a summary is not a place for colour. The
 * stats rise in with a 40ms stagger, once.
 *
 * `Card` is the full receipt with View diff and Rerun; `Row` is the same
 * figures on one 40px line, with the files folded underneath a chevron.
 */

const CSS = `
.ui-rsm { width: 100%; max-width: 520px; }
.ui-rsm__card { padding: 14px 16px 12px; }
.ui-rsm__head { display: flex; align-items: center; gap: 8px; min-height: 20px; }
.ui-rsm__head .ui-agent__badge { margin-inline-start: auto; }
.ui-rsm__grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-top: 12px; }
.ui-rsm__stat { min-width: 0; animation: ui-rise 420ms var(--ui-ease) both; animation-delay: calc(var(--i, 0) * 40ms); }
.ui-rsm__stat-label { font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); white-space: nowrap; }
.ui-rsm__stat-value {
  margin-top: 2px; font-size: 14px; line-height: 20px; font-weight: 500; letter-spacing: -0.011em; color: var(--ui-ink);
  font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.ui-rsm__stat-value span { color: var(--ui-muted); font-weight: 400; }
.ui-rsm__files { margin-top: 12px; padding-top: 10px; box-shadow: 0 -1px 0 var(--ui-line); }
.ui-rsm__files-head { font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); margin-bottom: 4px; font-variant-numeric: tabular-nums; }
.ui-rsm__file { display: flex; align-items: center; gap: 8px; height: 24px; }
.ui-rsm__file svg { color: var(--ui-muted); }
.ui-rsm__path { flex: 1; min-width: 0; font-family: var(--ui-mono); font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-rsm__diff { font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); font-variant-numeric: tabular-nums; flex: none; }
.ui-rsm__foot { display: flex; align-items: center; justify-content: flex-end; gap: 8px; margin-top: 12px; padding-top: 10px; box-shadow: 0 -1px 0 var(--ui-line); }
.ui-rsm__row-card { padding: 0; }
.ui-rsm__row {
  display: flex; align-items: center; gap: 10px; width: 100%; height: 40px; padding: 0 10px 0 12px;
  border-radius: var(--ui-radius-lg); color: var(--ui-ink); text-align: start; transition: background-color 140ms ease;
}
.ui-rsm__row[data-open] { border-bottom-left-radius: 0; border-bottom-right-radius: 0; }
.ui-rsm__row-title { font-weight: 500; flex: none; }
.ui-rsm__inline {
  display: flex; align-items: center; gap: 8px; min-width: 0; overflow: hidden;
  font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); font-variant-numeric: tabular-nums; white-space: nowrap;
}
.ui-rsm__inline > span { animation: ui-rise 420ms var(--ui-ease) both; animation-delay: calc(var(--i, 0) * 40ms); }
.ui-rsm__inline > span + span::before { content: "·"; margin-inline-end: 8px; opacity: .6; }
.ui-rsm__inline b { font-weight: 500; color: var(--ui-text); }
.ui-rsm__row .ui-agent__chevron { margin-inline-start: auto; }
.ui-rsm__row-files { padding: 2px 12px 10px; }
@container (max-width: 440px) {
  .ui-rsm__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ui-rsm__inline > span:nth-child(n + 3) { display: none; }
}
@media (hover: hover) {
  .ui-rsm__row:hover { background: var(--ui-subtle); }
}
`;

export type RunSummaryVariant = 'Card' | 'Row';

export interface ChangedFile {
  path: string;
  added: number;
  removed: number;
}

export interface RunSummaryProps {
  title?: string;
  durationMs?: number;
  steps?: number;
  tokensIn?: number;
  tokensOut?: number;
  cost?: number;
  files?: ChangedFile[];
  variant?: RunSummaryVariant;
  defaultOpen?: boolean;
  onViewDiff?: () => void;
  onRerun?: () => void;
  className?: string;
}

const DEFAULT_FILES: ChangedFile[] = [
  { path: 'src/lib/sla.ts', added: 4, removed: 1 },
  { path: 'src/reports/weekly-lanes.ts', added: 2, removed: 2 },
  { path: 'tests/lane-report.test.ts', added: 1, removed: 0 },
];

export function RunSummary({
  title = 'Run finished',
  durationMs = 112_000,
  steps = 5,
  tokensIn = 16_200,
  tokensOut = 2_100,
  cost = 0.0412,
  files = DEFAULT_FILES,
  variant = 'Card',
  defaultOpen = false,
  onViewDiff,
  onRerun,
  className,
}: RunSummaryProps) {
  const [open, setOpen] = React.useState(defaultOpen);
  // Bumped by Rerun so the stats rise in again.
  const [run, setRun] = React.useState(0);
  const panelId = React.useId();

  function rerun() {
    setRun((r) => r + 1);
    onRerun?.();
  }

  const stats = [
    { label: 'Duration', value: formatDuration(durationMs) },
    { label: 'Steps', value: String(steps) },
    { label: 'Tokens in / out', value: `${formatTokens(tokensIn)} / ${formatTokens(tokensOut)}` },
    { label: 'Cost', value: formatCost(cost) },
  ];

  const fileList = (
    <ul className="ui-rsm__list" aria-label={`${files.length} files changed`}>
      {files.map((file) => (
        <li key={file.path} className="ui-rsm__file">
          <Icon.File size={14} />
          <span className="ui-rsm__path">{file.path}</span>
          <span className="ui-rsm__diff">
            +{file.added} −{file.removed}
          </span>
        </li>
      ))}
    </ul>
  );

  return (
    <div
      className={cn('ui-agent ui-rsm', className)}
      data-variant={variant}
      data-open={open || undefined}
    >
      <KitStyles />
      <style href="ui-run-summary" precedence="ui-agent-block">
        {CSS}
      </style>
      {variant === 'Card' ? (
        <div className="ui-agent__card ui-rsm__card">
          <div className="ui-rsm__head">
            <span className="ui-agent__title">{title}</span>
            <Badge status="done">Done</Badge>
          </div>
          <dl className="ui-rsm__grid" key={run}>
            {stats.map((stat, index) => (
              <div
                key={stat.label}
                className="ui-rsm__stat"
                style={{ '--i': index } as React.CSSProperties}
              >
                <dt className="ui-rsm__stat-label">{stat.label}</dt>
                <dd className="ui-rsm__stat-value">{stat.value}</dd>
              </div>
            ))}
          </dl>
          <div className="ui-rsm__files">
            <div className="ui-rsm__files-head">{files.length} files changed</div>
            {fileList}
          </div>
          <div className="ui-rsm__foot">
            <Button tone="quiet" onClick={rerun}>
              <Icon.Refresh size={14} /> Rerun
            </Button>
            <Button tone="secondary" onClick={onViewDiff}>
              <Icon.Diff size={14} /> View diff
            </Button>
          </div>
        </div>
      ) : (
        <div className="ui-agent__card ui-rsm__row-card">
          <button
            type="button"
            className="ui-rsm__row"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls={panelId}
            data-open={open || undefined}
          >
            <Badge status="done">Done</Badge>
            <span className="ui-rsm__row-title">{title}</span>
            <span className="ui-rsm__inline">
              {stats.map((stat, index) => (
                <span key={stat.label} style={{ '--i': index } as React.CSSProperties}>
                  <b>{stat.value}</b>
                  {stat.label === 'Steps'
                    ? ' steps'
                    : stat.label === 'Tokens in / out'
                      ? ' tokens'
                      : ''}
                </span>
              ))}
            </span>
            <Icon.ChevronDown className="ui-agent__chevron" data-open={open || undefined} />
          </button>
          <Collapse open={open} id={panelId}>
            <div className="ui-rsm__row-files">{fileList}</div>
          </Collapse>
        </div>
      )}
    </div>
  );
}

export default RunSummary;
