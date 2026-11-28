'use client';

import * as React from 'react';
import {
  Button,
  Icon,
  KitStyles,
  PixelMark,
  cn,
  findAgent,
  formatDuration,
  useElapsed,
} from './agent-kit';

/**
 * A skeleton shaped like the reply that is coming — lines for a message,
 * three cards for sources, a header and four rows for a table — built from the
 * kit's sheen blocks. When the reply lands the skeleton fades and the content
 * rises in its place.
 *
 * Skeleton and content share one grid cell, so the card is always as tall as
 * the taller of the two and the swap never moves anything below it. Under
 * reduced motion the swap still happens; it just does not animate.
 */

const CSS = `
.ui-rs { width: 100%; max-width: 520px; }
.ui-rs__card { padding: 14px 16px 12px; }
.ui-rs__stack { display: grid; }
.ui-rs__layer { grid-area: 1 / 1; min-width: 0; }
.ui-rs__skeleton { transition: opacity 200ms ease, visibility 0s linear 200ms; }
.ui-rs[data-state="ready"] .ui-rs__skeleton { opacity: 0; visibility: hidden; }
.ui-rs__content { opacity: 0; visibility: hidden; }
.ui-rs[data-state="ready"] .ui-rs__content { opacity: 1; visibility: visible; }
.ui-rs[data-state="ready"] .ui-rs__content > * { animation: ui-rise 420ms var(--ui-ease) both; animation-delay: calc(var(--i, 0) * 40ms); }
.ui-rs__who { display: flex; align-items: center; gap: 8px; height: 20px; font-weight: 500; color: var(--ui-ink); }
.ui-rs__who span { font-weight: 400; color: var(--ui-muted); }
.ui-rs__name { width: 64px; height: 12px; }
.ui-rs__text { margin-top: 8px; color: var(--ui-text); overflow-wrap: anywhere; }
.ui-rs__text code { font-family: var(--ui-mono); font-size: 12px; letter-spacing: 0; color: var(--ui-ink); }
.ui-rs__lines { display: flex; flex-direction: column; gap: 8px; padding: 4px 0; margin-top: 8px; }
.ui-rs__line { height: 12px; }
.ui-rs__sources { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-top: 12px; }
.ui-rs__source {
  display: block; width: 100%; min-width: 0; padding: 8px 10px; text-align: start;
  border-radius: calc(var(--ui-radius-lg) - 2px); box-shadow: 0 0 0 1px var(--ui-line);
  transition: box-shadow 140ms ease, background-color 140ms ease;
}
.ui-rs__domain { display: flex; align-items: center; gap: 4px; height: 16px; font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); }
.ui-rs__domain span { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-rs__domain svg { color: var(--ui-muted); }
.ui-rs__stitle {
  margin-top: 2px; height: 32px; font-size: 12.5px; line-height: 16px; font-weight: 500; letter-spacing: 0; color: var(--ui-ink);
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.ui-rs__slot { display: flex; align-items: center; height: 16px; }
.ui-rs__slot + .ui-rs__slot { margin-top: 2px; }
.ui-rs__slot .ui-agent__sheen { height: 10px; }
.ui-rs__table { width: 100%; border-collapse: collapse; table-layout: fixed; margin-top: 12px; }
.ui-rs__table th { height: 32px; padding: 0 8px; text-align: start; font-size: 12px; line-height: 16px; font-weight: 500; letter-spacing: 0; color: var(--ui-muted); box-shadow: inset 0 -1px 0 var(--ui-line); }
.ui-rs__table td { height: 40px; padding: 0 8px; color: var(--ui-ink); font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; box-shadow: inset 0 -1px 0 var(--ui-line); }
.ui-rs__table tr:last-child td { box-shadow: none; }
.ui-rs__table th:not(:first-child), .ui-rs__table td:not(:first-child) { text-align: end; }
.ui-rs__table .ui-agent__sheen { display: inline-block; height: 12px; vertical-align: middle; }
.ui-rs__foot { display: flex; align-items: center; gap: 8px; margin-top: 12px; padding-top: 10px; box-shadow: 0 -1px 0 var(--ui-line); }
.ui-rs__foot-text { font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); font-variant-numeric: tabular-nums; }
.ui-rs__foot .ui-agent__btn { margin-inline-start: auto; }
@container (max-width: 440px) {
  .ui-rs__sources { grid-template-columns: 1fr; }
  .ui-rs__table th:nth-child(4), .ui-rs__table td:nth-child(4) { display: none; }
}
@media (hover: hover) {
  .ui-rs__source:hover { box-shadow: 0 0 0 1px var(--ui-line-strong); background: var(--ui-subtle); }
}
`;

export type ReplySkeletonVariant = 'Message' | 'Sources' | 'Table';

export interface ReplySource {
  domain: string;
  title: string;
  href?: string;
}

export interface ReplySkeletonProps {
  agentId?: string;
  /** The reply that lands. */
  text?: string;
  sources?: ReplySource[];
  columns?: string[];
  rows?: string[][];
  /** Milliseconds the skeleton shows before the reply lands. */
  delayMs?: number;
  variant?: ReplySkeletonVariant;
  className?: string;
}

const DEFAULT_TEXT =
  'The test expects a 24h grace window but staging sets GRACE to 48h, so breachSection flagged one lane too few. I changed lib/sla.ts to read the window from config instead of the constant, and the suite passes — 42 of 42.';

const DEFAULT_SOURCES: ReplySource[] = [
  { domain: 'docs.lattice.dev', title: 'SLA grace windows and how staging overrides them' },
  {
    domain: 'github.com',
    title: 'lattice/lattice #412 · lane-report flakes after the GRACE change',
  },
  { domain: 'vitest.dev', title: 'Mocking timers and dates in tests' },
];

const DEFAULT_COLUMNS = ['Lane', 'Sailings', 'Over SLA', 'Avg over'];

const DEFAULT_ROWS = [
  ['RTM → FXT', '14', '4', '2.3 d'],
  ['HAM → GOT', '9', '1', '0.4 d'],
  ['ANR → LEH', '11', '0', '—'],
  ['BRV → OSL', '7', '2', '1.1 d'],
];

const LINE_WIDTHS = ['94%', '82%', '48%'];
const CELL_WIDTHS = [
  ['64%', '36%', '28%', '44%'],
  ['58%', '28%', '28%', '44%'],
  ['62%', '36%', '28%', '20%'],
  ['56%', '28%', '28%', '44%'],
];

export function ReplySkeleton({
  agentId = 'juniper',
  text = DEFAULT_TEXT,
  sources = DEFAULT_SOURCES,
  columns = DEFAULT_COLUMNS,
  rows = DEFAULT_ROWS,
  delayMs = 2400,
  variant = 'Message',
  className,
}: ReplySkeletonProps) {
  const agent = findAgent(agentId);
  const [state, setState] = React.useState<'loading' | 'ready'>('loading');
  // Bumped by Replay so a second press restarts the wait even mid-load.
  const [run, setRun] = React.useState(0);
  const took = useElapsed(state === 'loading');

  React.useEffect(() => {
    if (state !== 'loading') return;
    const id = setTimeout(() => setState('ready'), delayMs);
    return () => clearTimeout(id);
  }, [state, run, delayMs]);

  function replay() {
    setState('loading');
    setRun((r) => r + 1);
  }

  const loading = state === 'loading';
  const withText = variant !== 'Table';

  return (
    <div className={cn('ui-agent ui-rs', className)} data-variant={variant} data-state={state}>
      <KitStyles />
      <style href="ui-reply-skeleton" precedence="ui-agent-block">
        {CSS}
      </style>
      <div className="ui-agent__card ui-rs__card">
        <div className="ui-rs__stack">
          {/* What is coming, in grey. */}
          <div className="ui-rs__layer ui-rs__skeleton" aria-hidden={!loading} aria-busy={loading}>
            <div className="ui-rs__who">
              <PixelMark id={agent.id} color={agent.color} working={loading} />
              <span className="ui-agent__sheen ui-rs__name" />
            </div>
            {withText && (
              <div className="ui-rs__lines">
                {LINE_WIDTHS.map((width) => (
                  <span key={width} className="ui-agent__sheen ui-rs__line" style={{ width }} />
                ))}
              </div>
            )}
            {variant === 'Sources' && (
              <div className="ui-rs__sources">
                {sources.map((source) => (
                  <div key={source.domain} className="ui-rs__source">
                    <div className="ui-rs__slot">
                      <span className="ui-agent__sheen" style={{ width: '56%' }} />
                    </div>
                    <div className="ui-rs__slot">
                      <span className="ui-agent__sheen" style={{ width: '92%' }} />
                    </div>
                    <div className="ui-rs__slot">
                      <span className="ui-agent__sheen" style={{ width: '64%' }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
            {variant === 'Table' && (
              <table className="ui-rs__table">
                <thead>
                  <tr>
                    {columns.map((column, index) => (
                      <th key={column}>
                        <span
                          className="ui-agent__sheen"
                          style={{ width: index === 0 ? '40%' : '56%' }}
                        />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, r) => (
                    <tr key={r}>
                      {row.map((_, c) => (
                        <td key={c}>
                          <span
                            className="ui-agent__sheen"
                            style={{ width: CELL_WIDTHS[r % CELL_WIDTHS.length][c] ?? '40%' }}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* The reply itself. */}
          <div className="ui-rs__layer ui-rs__content" aria-hidden={loading}>
            <div className="ui-rs__who" style={{ '--i': 0 } as React.CSSProperties}>
              <PixelMark id={agent.id} color={agent.color} />
              {agent.name} <span>· {agent.role}</span>
            </div>
            {withText && (
              <p className="ui-rs__text" style={{ '--i': 1 } as React.CSSProperties}>
                {text}
              </p>
            )}
            {variant === 'Sources' && (
              <div className="ui-rs__sources" style={{ '--i': 2 } as React.CSSProperties}>
                {sources.map((source) => (
                  <a
                    key={source.domain}
                    className="ui-rs__source"
                    href={source.href ?? `https://${source.domain}`}
                    target="_blank"
                    rel="noreferrer"
                    tabIndex={loading ? -1 : undefined}
                  >
                    <span className="ui-rs__domain">
                      <Icon.Globe size={12} />
                      <span>{source.domain}</span>
                    </span>
                    <span className="ui-rs__stitle">{source.title}</span>
                  </a>
                ))}
              </div>
            )}
            {variant === 'Table' && (
              <table className="ui-rs__table" style={{ '--i': 1 } as React.CSSProperties}>
                <thead>
                  <tr>
                    {columns.map((column) => (
                      <th key={column} scope="col">
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row[0]}>
                      {row.map((cell, c) => (
                        <td key={c}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="ui-rs__foot">
          <span className="ui-rs__foot-text" aria-live="polite">
            {loading ? `${agent.name} is writing` : `Replied in ${formatDuration(took)}`}
          </span>
          <Button tone="quiet" size="sm" onClick={replay}>
            <Icon.Refresh size={14} /> Replay
          </Button>
        </div>
      </div>
    </div>
  );
}

export default ReplySkeleton;
