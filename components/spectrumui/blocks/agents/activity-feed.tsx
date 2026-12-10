'use client';

import * as React from 'react';
import {
  Button,
  Icon,
  KitStyles,
  PixelMark,
  cn,
  findAgent,
  formatClock,
  useInterval,
  useLeaving,
  useReducedMotion,
} from './agent-kit';

/**
 * Everything the crew did, newest first. Each event is a mark, the agent's
 * name and what happened, and the clock time in tabular figures. Live events
 * rise in at the top while the list opens a slot for them, and once six are
 * showing the oldest leaves on the exit curve before it unmounts. Pause holds
 * arrivals in a small pill — "3 new events" — and clicking it lets them in
 * with a 40ms stagger, so the reader chooses when the feed moves.
 */

const CSS = `
.ui-af { width: 100%; max-width: 480px; }
.ui-af__card { display: flex; flex-direction: column; height: 380px; padding: 0; overflow: hidden; }
.ui-af__head { display: flex; align-items: center; gap: 8px; height: 44px; padding: 0 8px 0 16px; flex: none; box-shadow: 0 1px 0 var(--ui-line); }
.ui-af__title { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-af__head .ui-agent__meta { margin-inline-start: auto; flex: none; font-variant-numeric: tabular-nums; }
.ui-af__body { position: relative; flex: 1; min-height: 0; }
.ui-af__list { height: 100%; padding: 6px 4px; overflow: hidden; }
.ui-af__slot { display: grid; height: 48px; animation: ui-af-slot 320ms var(--ui-ease) both; animation-delay: calc(var(--i, 0) * 40ms); }
@keyframes ui-af-slot { 0% { height: 0; opacity: 0; } }
.ui-af__row {
  display: grid; grid-template-columns: 16px minmax(0, 1fr) auto; column-gap: 10px; align-items: center;
  height: 48px; padding: 0 12px; border-radius: calc(var(--ui-radius-lg) - 4px);
  animation: ui-rise 420ms var(--ui-ease) both; animation-delay: calc(var(--i, 0) * 40ms);
  transition: background-color 140ms ease;
}
.ui-af__text { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--ui-text); }
.ui-af__text b { font-weight: 500; color: var(--ui-ink); }
.ui-af__text code { font-family: var(--ui-mono); font-size: 12px; letter-spacing: 0; color: var(--ui-ink); }
.ui-af__time { font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); font-variant-numeric: tabular-nums; min-width: 36px; text-align: end; }
.ui-af__pillslot { display: grid; place-items: center; height: 40px; animation: ui-af-slot 320ms var(--ui-ease) both; }
.ui-af__pill {
  display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 10px 0 8px;
  border-radius: 999px; background: var(--ui-surface); box-shadow: var(--ui-shadow-popover);
  font-size: 12px; line-height: 16px; font-weight: 500; letter-spacing: 0; color: var(--ui-ink); white-space: nowrap;
  font-variant-numeric: tabular-nums; animation: ui-rise 320ms var(--ui-ease) both;
  transition: background-color 140ms ease;
}
.ui-af__pill svg { color: var(--ui-muted); }

@media (pointer: coarse) {
  .ui-af__pill { height: 32px; padding: 0 14px 0 12px; }
}
@container (max-width: 400px) {
  .ui-af__head { padding-inline-start: 12px; }
  .ui-af__head .ui-agent__meta { display: none; }
  .ui-af__row { padding: 0 8px; }
}
@media (hover: hover) {
  .ui-af__row:hover { background: var(--ui-subtle); }
  .ui-af__pill:hover { background: var(--ui-subtle); }
}
`;

export type ActivityFeedVariant = 'Live' | 'Paused';

export interface FeedEvent {
  id: string;
  /** An id from the kit's AGENTS. */
  agentId: string;
  /** What happened, after the agent's name. A \`code\` span renders in mono. */
  text: React.ReactNode;
  /** Epoch milliseconds; shown through formatClock. */
  at: number;
}

export interface ActivityFeedProps {
  /** Seed events, newest first. */
  events?: FeedEvent[];
  /** Events the live demo draws from, in order, cycling. */
  pool?: Array<Pick<FeedEvent, 'agentId' | 'text'>>;
  title?: string;
  variant?: ActivityFeedVariant;
  /** Milliseconds between arrivals. */
  arriveMs?: number;
  /** Rows kept on screen. */
  cap?: number;
  onEvent?: (event: FeedEvent) => void;
  className?: string;
}

/** A local-time base so formatClock reads the same on server and client. */
const BASE = new Date(2026, 10, 27, 14, 2).getTime();
const MIN = 60_000;

const SEED: FeedEvent[] = [
  {
    id: 's6',
    agentId: 'sable',
    text: (
      <>
        flagged the 24h assertion in <code>lane-report.test.ts</code>
      </>
    ),
    at: BASE + 26 * MIN,
  },
  {
    id: 's5',
    agentId: 'juniper',
    text: (
      <>
        edited <code>lib/sla.ts</code> · +4 −1
      </>
    ),
    at: BASE + 24 * MIN,
  },
  {
    id: 's4',
    agentId: 'marlow',
    text: (
      <>
        ran <code>run_tests</code> · 41 passed, 1 failed
      </>
    ),
    at: BASE + 21 * MIN,
  },
  {
    id: 's3',
    agentId: 'juniper',
    text: (
      <>
        read <code>config/sla.ts</code>
      </>
    ),
    at: BASE + 17 * MIN,
  },
  { id: 's2', agentId: 'atlas', text: 'handed implementation to Juniper', at: BASE + 9 * MIN },
  { id: 's1', agentId: 'atlas', text: 'started the run', at: BASE },
];

const POOL: Array<Pick<FeedEvent, 'agentId' | 'text'>> = [
  {
    agentId: 'juniper',
    text: (
      <>
        ran <code>grep</code> for breachSection · 3 hits
      </>
    ),
  },
  { agentId: 'sable', text: 'approved the diff with one nit' },
  {
    agentId: 'marlow',
    text: (
      <>
        ran <code>run_tests</code> · 42 passed
      </>
    ),
  },
  { agentId: 'atlas', text: 'handed the changelog to Quill' },
  {
    agentId: 'quill',
    text: (
      <>
        drafted <code>CHANGELOG.md</code> · 6 lines
      </>
    ),
  },
  {
    agentId: 'marlow',
    text: (
      <>
        ran <code>git_diff</code> · 2 files
      </>
    ),
  },
  { agentId: 'juniper', text: 'kept the 48h grace window' },
  { agentId: 'atlas', text: 'asked you to confirm the deploy' },
  {
    agentId: 'sable',
    text: (
      <>
        re-read <code>lib/sla.ts</code> after the edit
      </>
    ),
  },
  { agentId: 'quill', text: 'sent the release note to #ops' },
];

/** False during server render and hydration, true after; keeps client-only clocks off the first paint. */
function useHydrated() {
  return React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

type Row = FeedEvent & { stagger?: number };

export function ActivityFeed({
  events = SEED,
  pool = POOL,
  title = 'Activity',
  variant = 'Live',
  arriveMs = 1600,
  cap = 6,
  onEvent,
  className,
}: ActivityFeedProps) {
  const reduced = useReducedMotion();
  const hydrated = useHydrated();
  const [paused, setPaused] = React.useState(variant === 'Paused');
  const [held, setHeld] = React.useState<FeedEvent[]>([]);
  const [pillLeaving, setPillLeaving] = React.useState(false);
  const feed = useLeaving<Row>(events.slice(0, cap));
  const seq = React.useRef(0);
  const timers = React.useRef<Array<ReturnType<typeof setTimeout>>>([]);

  React.useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const { items, setItems, remove } = feed;

  /** Puts `batch` (newest first) on top and lets the overflow leave. */
  const push = React.useCallback(
    (batch: FeedEvent[]) => {
      const staggered = batch.map<Row>((event, i) => ({ ...event, stagger: reduced ? 0 : i }));
      setItems((list) => [...staggered, ...list.map((row) => ({ ...row, stagger: 0 }))]);
      const keep = cap;
      const overflow = items.filter((row) => !row.leaving).slice(Math.max(0, keep - batch.length));
      overflow.forEach((row) => remove(row.id));
    },
    [cap, items, reduced, remove, setItems],
  );

  useInterval(
    () => {
      const next = pool[seq.current % pool.length];
      seq.current += 1;
      const event: FeedEvent = {
        id: `e${seq.current}-${Date.now().toString(36)}`,
        ...next,
        at: Date.now(),
      };
      onEvent?.(event);
      if (paused) {
        setHeld((list) => [event, ...list]);
        setPillLeaving(false);
      } else {
        push([event]);
      }
    },
    pool.length > 0 ? arriveMs : null,
  );

  function flush() {
    if (held.length === 0 || pillLeaving) return;
    push(held);
    setPillLeaving(true);
    timers.current.push(
      setTimeout(() => {
        setHeld([]);
        setPillLeaving(false);
      }, 280),
    );
  }

  const live = !paused;
  const shown = items.filter((row) => !row.leaving).length;

  return (
    <div
      className={cn('ui-agent ui-af', className)}
      data-variant={variant}
      data-live={live || undefined}
    >
      <KitStyles />
      <style href="ui-activity-feed" precedence="ui-agent-block">
        {CSS}
      </style>
      <div className="ui-agent__card ui-af__card">
        <div className="ui-af__head">
          <span className="ui-agent__title ui-af__title">{title}</span>
          <span className="ui-agent__meta" aria-live="polite">
            {live ? `Live · ${shown} shown` : `Paused · ${held.length} held`}
          </span>
          <Button
            tone="quiet"
            size="sm"
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
            aria-label={paused ? 'Resume the feed' : 'Pause the feed'}
          >
            {paused ? <Icon.Play size={14} /> : <Icon.Pause size={14} />}
            {paused ? 'Resume' : 'Pause'}
          </Button>
        </div>

        <div className="ui-af__body">
          <ol className="ui-af__list ui-agent__fade" aria-live="polite" aria-relevant="additions">
            {held.length > 0 && (
              <li className="ui-af__pillslot" data-leaving={pillLeaving || undefined}>
                <button type="button" className="ui-af__pill" onClick={flush}>
                  <Icon.ArrowUp size={14} />
                  {held.length} new {held.length === 1 ? 'event' : 'events'}
                </button>
              </li>
            )}
            {items.map((row) => {
              const agent = findAgent(row.agentId);
              return (
                <li
                  key={row.id}
                  className="ui-af__slot"
                  style={{ '--i': row.stagger ?? 0 } as React.CSSProperties}
                  data-leaving={row.leaving || undefined}
                >
                  <div className="ui-af__row">
                    <PixelMark id={agent.id} color={agent.color} />
                    <span className="ui-af__text">
                      <b>{agent.name}</b> {row.text}
                    </span>
                    <span className="ui-af__time">{hydrated ? formatClock(row.at) : ''}</span>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
}

export default ActivityFeed;
