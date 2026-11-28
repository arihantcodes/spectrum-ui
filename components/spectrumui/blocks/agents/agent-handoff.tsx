'use client';

import * as React from 'react';
import {
  Button,
  Chip,
  Icon,
  KitStyles,
  PixelMark,
  cn,
  findAgent,
  formatClock,
  useInterval,
} from './agent-kit';

/**
 * The baton passing down a run. Timeline lists each handoff as a row — the
 * two marks, an arrow, what was handed over and when — with one 2px bar on
 * the left edge that glides to the handoff in progress as the run advances;
 * rows behind it fall to muted, rows ahead sit at placeholder tone. Compact
 * folds the same run into a chain of agent chips joined by small arrows, the
 * one holding the baton tinted darker. Both advance on a timer you can pause,
 * and clicking a row or chip jumps the run there.
 */

const CSS = `
.ui-ah { width: 100%; max-width: 520px; }
.ui-ah__card { padding: 4px; }
.ui-ah__head { display: flex; align-items: center; gap: 8px; height: 40px; padding: 0 8px 0 12px; }
.ui-ah__title { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-ah__head .ui-agent__meta { margin-inline-start: auto; flex: none; font-variant-numeric: tabular-nums; }
.ui-ah__list { position: relative; }
.ui-ah__bar {
  position: absolute; left: 0; width: 2px; height: 40px; border-radius: 1px; background: var(--ui-ink);
  transition: top 240ms var(--ui-ease); pointer-events: none;
}
.ui-ah__row {
  display: grid; grid-template-columns: 56px minmax(0, 1fr) auto; column-gap: 12px; align-items: center;
  width: 100%; height: 64px; padding: 0 12px 0 14px; border-radius: calc(var(--ui-radius-lg) - 4px);
  text-align: start; color: var(--ui-ink); transition: background-color 140ms ease;
}
.ui-ah__row[data-inset-focus]:focus-visible { outline-offset: -2px; }
.ui-ah__marks { display: flex; align-items: center; gap: 4px; color: var(--ui-muted); transition: opacity 160ms ease; }
.ui-ah__marks svg { width: 12px; height: 12px; }
.ui-ah__text { display: flex; flex-direction: column; min-width: 0; }
.ui-ah__names { font-weight: 500; color: var(--ui-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: color 160ms ease; }
.ui-ah__summary { color: var(--ui-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: color 160ms ease; }
.ui-ah__time { font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); font-variant-numeric: tabular-nums; flex: none; transition: color 160ms ease; }
.ui-ah__row[data-state="past"] .ui-ah__names, .ui-ah__row[data-state="past"] .ui-ah__summary { color: var(--ui-muted); }
.ui-ah__row[data-state="past"] .ui-ah__marks { opacity: .6; }
.ui-ah__row[data-state="future"] .ui-ah__names, .ui-ah__row[data-state="future"] .ui-ah__summary, .ui-ah__row[data-state="future"] .ui-ah__time { color: var(--ui-placeholder); }
.ui-ah__row[data-state="future"] .ui-ah__marks { opacity: .4; }

.ui-ah[data-variant="Compact"] .ui-ah__card { padding: 12px 16px 14px; }
.ui-ah[data-variant="Compact"] .ui-ah__head { height: 28px; padding: 0; margin-bottom: 10px; }
.ui-ah__chain { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; min-height: 24px; }
.ui-ah__pick { border-radius: var(--ui-radius-sm); }
.ui-ah__chip { transition: background-color 160ms ease, opacity 160ms ease; }
.ui-ah__chip[data-active] { background: color-mix(in srgb, var(--agent) 22%, transparent); }
.ui-ah__chain .ui-ah__pick[data-state="future"] .ui-ah__chip { opacity: .55; }
.ui-ah__arrow { color: var(--ui-placeholder); flex: none; }
.ui-ah__now { display: flex; align-items: center; gap: 8px; margin-top: 10px; min-height: 20px; }
.ui-ah__now-text { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--ui-text); }
.ui-ah__now-text b { font-weight: 500; color: var(--ui-ink); }
.ui-ah__now .ui-ah__time { margin-inline-start: auto; }

@media (pointer: coarse) {
  .ui-ah__pick { padding: 4px 0; }
}
@container (max-width: 440px) {
  .ui-ah__row { grid-template-columns: 56px minmax(0, 1fr); }
  .ui-ah__row .ui-ah__time { display: none; }
  .ui-ah__head .ui-agent__meta { display: none; }
}
@media (hover: hover) {
  .ui-ah__row:hover { background: var(--ui-subtle); }
  .ui-ah__chain .ui-ah__pick[data-state="future"] .ui-ah__chip:hover { opacity: 1; }
}
`;

export type AgentHandoffVariant = 'Timeline' | 'Compact';

export interface Handoff {
  id: string;
  /** Ids from the kit's AGENTS. */
  from: string;
  to: string;
  summary: string;
  /** Epoch milliseconds; shown through formatClock. */
  at: number;
}

export interface AgentHandoffProps {
  handoffs?: Handoff[];
  title?: string;
  variant?: AgentHandoffVariant;
  /** Milliseconds between advances. */
  stepMs?: number;
  defaultIndex?: number;
  defaultPaused?: boolean;
  onAdvance?: (index: number) => void;
  className?: string;
}

/** A local-time base so formatClock reads the same on server and client. */
const BASE = new Date(2026, 10, 27, 14, 2).getTime();
const MIN = 60_000;

const DEFAULT_HANDOFFS: Handoff[] = [
  {
    id: 'h1',
    from: 'atlas',
    to: 'juniper',
    summary: 'Research done, handing over implementation',
    at: BASE,
  },
  {
    id: 'h2',
    from: 'juniper',
    to: 'sable',
    summary: 'Fix drafted, +4 −1 across two files, ready for review',
    at: BASE + 7 * MIN,
  },
  {
    id: 'h3',
    from: 'sable',
    to: 'marlow',
    summary: 'Approved with one nit, run the suite on staging',
    at: BASE + 15 * MIN,
  },
  {
    id: 'h4',
    from: 'marlow',
    to: 'quill',
    summary: '42 passed, write the changelog entry',
    at: BASE + 24 * MIN,
  },
];

const ROW = 64;
const CARD_PAD = 4;
const HEAD = 40;

export function AgentHandoff({
  handoffs = DEFAULT_HANDOFFS,
  title = 'Fix the failing lane-report test',
  variant = 'Timeline',
  stepMs = 2200,
  defaultIndex = 1,
  defaultPaused = false,
  onAdvance,
  className,
}: AgentHandoffProps) {
  const [index, setIndex] = React.useState(() =>
    Math.min(defaultIndex, Math.max(handoffs.length - 1, 0)),
  );
  const [paused, setPaused] = React.useState(defaultPaused);
  const count = handoffs.length;

  useInterval(
    () => {
      setIndex((i) => {
        const next = (i + 1) % count;
        onAdvance?.(next);
        return next;
      });
    },
    paused || count < 2 ? null : stepMs,
  );

  function jump(i: number) {
    setIndex(i);
    onAdvance?.(i);
  }

  const current = handoffs[index];
  const agents = React.useMemo(() => {
    const ids: string[] = [];
    handoffs.forEach((handoff) => {
      if (!ids.includes(handoff.from)) ids.push(handoff.from);
      if (!ids.includes(handoff.to)) ids.push(handoff.to);
    });
    return ids;
  }, [handoffs]);
  const holder = current?.to;
  const holderIndex = agents.indexOf(holder);

  const toggle = (
    <Button
      tone="quiet"
      size="sm"
      onClick={() => setPaused((p) => !p)}
      aria-pressed={paused}
      aria-label={paused ? 'Resume the run' : 'Pause the run'}
    >
      {paused ? <Icon.Play size={14} /> : <Icon.Pause size={14} />}
      {paused ? 'Resume' : 'Pause'}
    </Button>
  );

  return (
    <div
      className={cn('ui-agent ui-ah', className)}
      data-variant={variant}
      data-live={!paused || undefined}
    >
      <KitStyles />
      <style href="ui-agent-handoff" precedence="ui-agent-block">
        {CSS}
      </style>
      <div className="ui-agent__card ui-ah__card">
        <div className="ui-ah__head">
          <span className="ui-agent__title ui-ah__title">{title}</span>
          <span className="ui-agent__meta" aria-live="polite">
            Handoff {index + 1} of {count}
          </span>
          {toggle}
        </div>

        {variant === 'Timeline' ? (
          <div className="ui-ah__list" role="list">
            <span
              className="ui-ah__bar"
              style={{ top: index * ROW + (ROW - 40) / 2 }}
              aria-hidden="true"
            />
            {handoffs.map((handoff, i) => {
              const from = findAgent(handoff.from);
              const to = findAgent(handoff.to);
              const state = i < index ? 'past' : i === index ? 'current' : 'future';
              return (
                <button
                  key={handoff.id}
                  type="button"
                  role="listitem"
                  className="ui-ah__row"
                  data-state={state}
                  aria-current={state === 'current' ? 'step' : undefined}
                  onClick={() => jump(i)}
                  data-inset-focus=""
                >
                  <span className="ui-ah__marks">
                    <PixelMark id={from.id} color={from.color} />
                    <Icon.ArrowRight size={12} />
                    <PixelMark id={to.id} color={to.color} working={state === 'current'} />
                  </span>
                  <span className="ui-ah__text">
                    <span className="ui-ah__names">
                      {from.name} → {to.name}
                    </span>
                    <span className="ui-ah__summary">{handoff.summary}</span>
                  </span>
                  <span className="ui-ah__time">{formatClock(handoff.at)}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <>
            <div className="ui-ah__chain" role="list">
              {agents.map((id, i) => {
                const agent = findAgent(id);
                const state = i < holderIndex ? 'past' : i === holderIndex ? 'current' : 'future';
                const target = Math.max(0, i - 1);
                return (
                  <React.Fragment key={id}>
                    {i > 0 && <Icon.ArrowRight className="ui-ah__arrow" size={12} />}
                    <button
                      type="button"
                      role="listitem"
                      className="ui-ah__pick"
                      data-state={state}
                      aria-current={state === 'current' ? 'step' : undefined}
                      onClick={() => jump(Math.min(target, count - 1))}
                    >
                      <Chip
                        agent={agent.color}
                        className="ui-ah__chip"
                        data-active={state === 'current' ? '' : undefined}
                      >
                        <PixelMark
                          id={agent.id}
                          color={agent.color}
                          working={state === 'current'}
                        />
                        {agent.name}
                      </Chip>
                    </button>
                  </React.Fragment>
                );
              })}
            </div>
            {current && (
              <div className="ui-ah__now">
                <span className="ui-ah__now-text">
                  <b>
                    {findAgent(current.from).name} → {findAgent(current.to).name}
                  </b>{' '}
                  · {current.summary}
                </span>
                <span className="ui-ah__time">{formatClock(current.at)}</span>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default AgentHandoff;
