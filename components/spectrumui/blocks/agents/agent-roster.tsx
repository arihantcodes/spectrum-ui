'use client';

import * as React from 'react';
import {
  Avatar,
  Badge,
  KitStyles,
  PixelMark,
  cn,
  findAgent,
  formatDuration,
  useElapsed,
  type BadgeStatus,
} from './agent-kit';

/**
 * Who is on the run and what each of them is doing right now. Five rows: the
 * avatar wears the spinning ring while its agent works and dims to idle when
 * it has nothing, the task truncates to one line, and the working rows carry a
 * live timer in tabular figures. One highlight glides between rows as you
 * click or arrow through them; the grid variant lays the same five out as
 * cards with the large pixel mark for a wider panel.
 */

const CSS = `
.ui-rs { width: 100%; max-width: 520px; }
.ui-rs__card { padding: 4px; }
.ui-rs__head { display: flex; align-items: center; gap: 8px; height: 40px; padding: 0 12px; }
.ui-rs__title { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-rs__count { margin-inline-start: auto; flex: none; font-variant-numeric: tabular-nums; }
.ui-rs__list { position: relative; }
.ui-rs__indicator {
  position: absolute; left: 0; right: 0; height: 44px; z-index: 0;
  border-radius: calc(var(--ui-radius-lg) - 4px); background: var(--ui-subtle);
  transition: top 240ms var(--ui-ease); pointer-events: none;
}
.ui-rs__row {
  position: relative; z-index: 1; display: grid; grid-template-columns: 24px minmax(0, 1fr) auto; column-gap: 10px; align-items: center;
  width: 100%; height: 44px; padding: 0 10px 0 12px; border-radius: calc(var(--ui-radius-lg) - 4px);
  text-align: start; color: var(--ui-ink); transition: background-color 140ms ease;
}
.ui-rs__text { display: grid; grid-auto-rows: max-content; align-content: center; min-height: 36px; min-width: 0; }
.ui-rs__line { display: flex; align-items: baseline; gap: 6px; min-width: 0; height: 20px; line-height: 20px; }
.ui-rs__name { font-weight: 500; color: var(--ui-ink); flex: none; }
.ui-rs__role { font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); white-space: nowrap; }
.ui-rs__task { font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-rs__row[data-status="idle"] .ui-rs__name { color: var(--ui-muted); }
.ui-rs__row[data-status="idle"] .ui-rs__task { color: var(--ui-placeholder); }
.ui-rs__side { display: flex; align-items: center; gap: 8px; }
.ui-rs__time { min-width: 36px; text-align: end; font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); font-variant-numeric: tabular-nums; }

.ui-rs[data-variant="Grid"] .ui-rs__list { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; }
.ui-rs__cell {
  display: flex; flex-direction: column; gap: 10px; min-width: 0; padding: 12px;
  border-radius: calc(var(--ui-radius-lg) - 4px); text-align: start; color: var(--ui-ink);
  transition: background-color 140ms ease, box-shadow 140ms ease;
}
.ui-rs__cell[aria-selected="true"] { background: var(--ui-subtle); box-shadow: inset 0 0 0 1px var(--ui-line); }
.ui-rs__cell-head { display: flex; align-items: center; gap: 10px; min-width: 0; }
.ui-rs__cell-head .ui-rs__text { flex: 1; }
.ui-rs__cell-head .ui-rs__name { display: block; height: 20px; line-height: 20px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-rs__cell-foot { display: flex; align-items: center; gap: 8px; min-width: 0; }
.ui-rs__cell-foot .ui-rs__task { flex: 1; }
.ui-rs__cell[data-status="idle"] .ui-rs__name { color: var(--ui-muted); }
.ui-rs__cell[data-status="idle"] .ui-rs__task { color: var(--ui-placeholder); }
.ui-rs__cell[data-status="idle"] .ui-agent__mark { opacity: .4; }

@media (pointer: coarse) {
  .ui-rs__row { height: 48px; }
  .ui-rs__indicator { height: 48px; }
}
@container (max-width: 440px) {
  .ui-rs__role { display: none; }
  .ui-rs__time { display: none; }
  .ui-rs[data-variant="Grid"] .ui-rs__list { grid-template-columns: 1fr; }
}
@media (hover: hover) {
  .ui-rs__row:hover { background: var(--ui-subtle); }
  .ui-rs__row[aria-selected="true"]:hover { background: transparent; }
  .ui-rs__cell:hover { background: var(--ui-subtle); }
}
`;

export type AgentRosterVariant = 'List' | 'Grid';
export type RosterStatus = 'working' | 'needs-you' | 'done' | 'idle';

export interface RosterAgent {
  /** An id from the kit's AGENTS; name, role and colour come from there. */
  id: string;
  status: RosterStatus;
  /** What the agent is doing now, one line. */
  task: string;
  /** Milliseconds already on the clock when the block mounts (working agents only). */
  elapsedMs?: number;
}

export interface AgentRosterProps {
  agents?: RosterAgent[];
  title?: string;
  variant?: AgentRosterVariant;
  defaultSelected?: string;
  onSelect?: (id: string) => void;
  className?: string;
}

const DEFAULT_AGENTS: RosterAgent[] = [
  {
    id: 'atlas',
    status: 'working',
    task: 'Orchestrating · waiting on Juniper’s diff',
    elapsedMs: 4 * 60_000 + 12_000,
  },
  { id: 'juniper', status: 'working', task: 'Drafting a fix in lib/sla.ts', elapsedMs: 72_000 },
  { id: 'sable', status: 'needs-you', task: 'Review blocked · needs the staging secret' },
  { id: 'marlow', status: 'done', task: 'Ran the suite · 42 passed' },
  { id: 'quill', status: 'idle', task: 'No task yet' },
];

const BADGE: Record<RosterStatus, { status: BadgeStatus; label: string }> = {
  working: { status: 'running', label: 'Working' },
  'needs-you': { status: 'needs-you', label: 'Needs you' },
  done: { status: 'done', label: 'Done' },
  idle: { status: 'neutral', label: 'Idle' },
};

const ROW = 44;

/** A live timer for one working agent; a component so each row owns its own tick. */
function Elapsed({ from }: { from: number }) {
  const ms = useElapsed(true, from);
  return <>{formatDuration(ms)}</>;
}

export function AgentRoster({
  agents = DEFAULT_AGENTS,
  title = 'Fix the failing lane-report test',
  variant = 'List',
  defaultSelected,
  onSelect,
  className,
}: AgentRosterProps) {
  const [selected, setSelected] = React.useState(defaultSelected ?? agents[0]?.id ?? '');
  const refs = React.useRef(new Map<string, HTMLButtonElement>());
  const index = Math.max(
    0,
    agents.findIndex((agent) => agent.id === selected),
  );
  const grid = variant === 'Grid';

  function select(id: string) {
    setSelected(id);
    onSelect?.(id);
  }

  function moveTo(next: number) {
    const clamped = Math.min(Math.max(next, 0), agents.length - 1);
    const id = agents[clamped].id;
    select(id);
    refs.current.get(id)?.focus();
  }

  function onKeyDown(event: React.KeyboardEvent) {
    const step = grid ? 2 : 1;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        moveTo(index + step);
        break;
      case 'ArrowUp':
        event.preventDefault();
        moveTo(index - step);
        break;
      case 'ArrowRight':
        if (!grid) return;
        event.preventDefault();
        moveTo(index + 1);
        break;
      case 'ArrowLeft':
        if (!grid) return;
        event.preventDefault();
        moveTo(index - 1);
        break;
      case 'Home':
        event.preventDefault();
        moveTo(0);
        break;
      case 'End':
        event.preventDefault();
        moveTo(agents.length - 1);
        break;
    }
  }

  const working = agents.filter((agent) => agent.status === 'working').length;
  const needsYou = agents.filter((agent) => agent.status === 'needs-you').length;
  const count = [`${working} working`, needsYou > 0 ? `${needsYou} needs you` : null]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className={cn('ui-agent ui-rs', className)} data-variant={variant}>
      <KitStyles />
      <style href="ui-agent-roster" precedence="ui-agent-block">
        {CSS}
      </style>
      <div className="ui-agent__card ui-rs__card">
        <div className="ui-rs__head">
          <span className="ui-agent__title ui-rs__title">{title}</span>
          <span className="ui-agent__meta ui-rs__count">{count}</span>
        </div>

        <div
          className="ui-rs__list"
          role="listbox"
          aria-label="Agents on this run"
          onKeyDown={onKeyDown}
        >
          {!grid && (
            <span className="ui-rs__indicator" style={{ top: index * ROW }} aria-hidden="true" />
          )}
          {agents.map((entry) => {
            const agent = findAgent(entry.id);
            const badge = BADGE[entry.status];
            const isSelected = entry.id === selected;
            const common = {
              ref: (node: HTMLButtonElement | null) => {
                if (node) refs.current.set(entry.id, node);
                else refs.current.delete(entry.id);
              },
              type: 'button' as const,
              role: 'option',
              'aria-selected': isSelected,
              tabIndex: isSelected ? 0 : -1,
              'data-status': entry.status,
              onClick: () => select(entry.id),
            };

            if (grid) {
              return (
                <button key={entry.id} {...common} className="ui-rs__cell">
                  <span className="ui-rs__cell-head">
                    <PixelMark
                      id={agent.id}
                      color={agent.color}
                      size="lg"
                      working={entry.status === 'working'}
                    />
                    <span className="ui-rs__text">
                      <span className="ui-rs__name">{agent.name}</span>
                      <span className="ui-rs__role">{agent.role}</span>
                    </span>
                    <Badge status={badge.status}>{badge.label}</Badge>
                  </span>
                  <span className="ui-rs__cell-foot">
                    <span className="ui-rs__task">{entry.task}</span>
                    {entry.status === 'working' && (
                      <span className="ui-rs__time">
                        <Elapsed from={entry.elapsedMs ?? 0} />
                      </span>
                    )}
                  </span>
                </button>
              );
            }

            return (
              <button key={entry.id} {...common} className="ui-rs__row">
                <Avatar
                  name={agent.name}
                  color={agent.color}
                  working={entry.status === 'working'}
                  idle={entry.status === 'idle'}
                />
                <span className="ui-rs__text">
                  <span className="ui-rs__line">
                    <span className="ui-rs__name">{agent.name}</span>
                    <span className="ui-rs__role">{agent.role}</span>
                  </span>
                  <span className="ui-rs__task">{entry.task}</span>
                </span>
                <span className="ui-rs__side">
                  <Badge status={badge.status}>{badge.label}</Badge>
                  <span className="ui-rs__time">
                    {entry.status === 'working' && <Elapsed from={entry.elapsedMs ?? 0} />}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default AgentRoster;
