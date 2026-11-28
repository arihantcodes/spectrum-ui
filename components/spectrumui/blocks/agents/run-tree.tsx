'use client';

import * as React from 'react';
import {
  AGENTS,
  Badge,
  Button,
  Collapse,
  Icon,
  KitStyles,
  PixelMark,
  cn,
  findAgent,
  formatCost,
  formatTokens,
  type BadgeStatus,
} from './agent-kit';

/**
 * The shape of a run: who spawned whom. Nodes are small HTML cards laid over
 * an SVG of links, so the text stays crisp and selectable while the links can
 * draw themselves. Each link is its own 1×1 SVG box stretched to the gap it
 * spans, with a non-scaling stroke, so when the layout recentres the box
 * glides on the same curve as the node it joins and the two never part.
 * Fan-out puts the orchestrator over its workers; Pipeline runs the chain
 * left to right. Adding a worker draws a new link and rises its node in after;
 * removing one retracts the link first, then the node leaves. The stage keeps
 * one height per variant, so neither ever moves the page.
 */

const CSS = `
.ui-rt { width: 100%; max-width: 600px; }
.ui-rt__card { padding: 12px 16px 12px; }
.ui-rt__head { display: flex; align-items: center; gap: 8px; min-height: 24px; margin-bottom: 10px; }
.ui-rt__title { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-rt__head .ui-agent__meta { margin-inline-start: auto; flex: none; font-variant-numeric: tabular-nums; }
.ui-rt__stage { position: relative; border-radius: var(--ui-radius-lg); background: var(--ui-subtle); padding: 16px; }
.ui-rt__field { position: relative; width: 100%; }
.ui-rt[data-variant="Fan-out"] .ui-rt__field { height: 216px; }
.ui-rt[data-variant="Pipeline"] .ui-rt__field { height: 88px; }

.ui-rt__link {
  position: absolute; overflow: visible; pointer-events: none;
  transition: left 240ms var(--ui-ease), top 240ms var(--ui-ease), width 240ms var(--ui-ease), height 240ms var(--ui-ease);
}
.ui-rt__path {
  fill: none; stroke: var(--ui-line-strong); stroke-width: 1.5; stroke-linecap: round; vector-effect: non-scaling-stroke;
  stroke-dasharray: 1 1; stroke-dashoffset: 1; transition: stroke-dashoffset 420ms var(--ui-ease);
}
.ui-rt__link[data-drawn] .ui-rt__path { stroke-dashoffset: 0; }
.ui-rt__link[data-retract] .ui-rt__path { stroke-dashoffset: 1; transition-duration: 280ms; }

.ui-rt__node {
  position: absolute; z-index: 1; width: var(--w);
  background: var(--ui-surface); border-radius: var(--ui-radius); box-shadow: var(--ui-shadow-card);
  animation: ui-rise 420ms var(--ui-ease) both; animation-delay: var(--delay, 0ms);
  transition: left 240ms var(--ui-ease), top 240ms var(--ui-ease), width 240ms var(--ui-ease);
}
.ui-rt__node[data-active] { z-index: 2; }
.ui-rt__body { display: block; width: 100%; height: 58px; padding: 8px 10px; border-radius: var(--ui-radius); text-align: start; color: var(--ui-ink); }
.ui-rt__body[data-inset-focus]:focus-visible { outline-offset: -2px; }
.ui-rt__row { display: flex; align-items: center; gap: 6px; min-width: 0; height: 20px; }
.ui-rt__name { font-weight: 500; color: var(--ui-ink); min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-rt__row2 { display: flex; align-items: center; gap: 6px; min-width: 0; height: 20px; margin-top: 2px; }
.ui-rt__task { flex: 1; min-width: 0; font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-rt__node[data-status="queued"] .ui-rt__task { color: var(--ui-placeholder); }
.ui-rt__x { position: absolute; top: 4px; right: 4px; z-index: 1; opacity: 0; background: var(--ui-surface); transition: opacity 140ms ease, background-color 140ms ease, color 140ms ease; }
.ui-rt__detail { padding: 0 10px 8px; font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-variant-numeric: tabular-nums; }
.ui-rt__detail b { font-weight: 500; color: var(--ui-text); }
.ui-rt__field[data-dense] .ui-rt__row2 .ui-agent__badge { display: none; }

.ui-rt__foot { display: flex; align-items: center; gap: 8px; margin-top: 10px; min-height: 24px; }
.ui-rt__foot .ui-agent__meta { font-variant-numeric: tabular-nums; }
.ui-rt__foot .ui-agent__btn { margin-inline-start: auto; }

@media (pointer: coarse) {
  .ui-rt__x { opacity: 1; }
}
@container (max-width: 520px) {
  .ui-rt__stage { padding: 12px; }
  .ui-rt[data-variant="Fan-out"] .ui-rt__field { height: 200px; }
  .ui-rt__row2 .ui-agent__badge { display: none; }
  .ui-rt__head .ui-agent__meta { display: none; }
}
@media (hover: hover) {
  .ui-rt__body:hover { background: var(--ui-subtle); }
  .ui-rt__node:hover .ui-rt__x, .ui-rt__node:focus-within .ui-rt__x, .ui-rt__x:focus-visible { opacity: 1; }
}
`;

export type RunTreeVariant = 'Fan-out' | 'Pipeline';
export type TreeNodeStatus = 'running' | 'done' | 'needs-you' | 'queued' | 'failed';

export interface TreeNode {
  id: string;
  /** An id from the kit's AGENTS; name and colour come from there. */
  agentId: string;
  task: string;
  status: TreeNodeStatus;
  tokens?: number;
  costUsd?: number;
  /** Set on nodes the block spawned, so they draw in at once and can be removed. */
  fresh?: boolean;
}

export interface RunTreeProps {
  /** Fan-out: the first node is the orchestrator, the rest its workers. Pipeline: the chain in order. */
  nodes?: TreeNode[];
  title?: string;
  variant?: RunTreeVariant;
  onAdd?: (node: TreeNode) => void;
  onRemove?: (id: string) => void;
  className?: string;
}

const BADGE: Record<TreeNodeStatus, { status: BadgeStatus; label: string }> = {
  running: { status: 'running', label: 'Running' },
  done: { status: 'done', label: 'Done' },
  'needs-you': { status: 'needs-you', label: 'Needs you' },
  queued: { status: 'neutral', label: 'Queued' },
  failed: { status: 'failed', label: 'Failed' },
};

const FAN_OUT: TreeNode[] = [
  {
    id: 'atlas',
    agentId: 'atlas',
    task: 'Orchestrating three workers',
    status: 'running',
    tokens: 18_400,
    costUsd: 0.061,
  },
  {
    id: 'juniper',
    agentId: 'juniper',
    task: 'Drafting a fix in lib/sla.ts',
    status: 'running',
    tokens: 12_400,
    costUsd: 0.042,
  },
  {
    id: 'sable',
    agentId: 'sable',
    task: 'Reviewing the grace window',
    status: 'needs-you',
    tokens: 6_100,
    costUsd: 0.019,
  },
  {
    id: 'marlow',
    agentId: 'marlow',
    task: 'Ran the suite · 42 passed',
    status: 'done',
    tokens: 3_900,
    costUsd: 0.011,
  },
];

const PIPELINE: TreeNode[] = [
  {
    id: 'atlas',
    agentId: 'atlas',
    task: 'Scoped the failing test',
    status: 'done',
    tokens: 8_200,
    costUsd: 0.027,
  },
  {
    id: 'juniper',
    agentId: 'juniper',
    task: 'Drafting a fix in lib/sla.ts',
    status: 'running',
    tokens: 12_400,
    costUsd: 0.042,
  },
  { id: 'sable', agentId: 'sable', task: 'Waiting on the diff', status: 'queued' },
  { id: 'marlow', agentId: 'marlow', task: 'Will run the suite', status: 'queued' },
];

const SPAWN_TASKS: Record<string, string> = {
  atlas: 'Scoping the follow-up',
  juniper: 'Porting the fix to staging',
  sable: 'Second review pass',
  marlow: 'Re-running the suite',
  quill: 'Writing the changelog entry',
};

const NODE_H = 58;
const MAX_W = 150;
const MIN_W = 96;
const CHAIN_GAP = 28;
const ROW_GAP = 72;
const LEAVE_MS = 280;

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface Placed {
  node: TreeNode;
  x: number;
  y: number;
  /** The incoming link, absent on the first node. */
  link?: { box: Box; d: string };
}

function clamp(n: number, lo: number, hi: number) {
  return Math.min(Math.max(n, lo), hi);
}

/** Positions in px for a field `width` wide; links are 1×1 boxes stretched over their gap. */
function layout(variant: RunTreeVariant, nodes: TreeNode[], width: number) {
  const count = nodes.length;
  if (count === 0) return { placed: [] as Placed[], nodeWidth: MAX_W };

  if (variant === 'Pipeline') {
    const nodeWidth = clamp((width - (count - 1) * CHAIN_GAP) / count, MIN_W, MAX_W);
    const total = count * nodeWidth + (count - 1) * CHAIN_GAP;
    const x0 = Math.max(0, (width - total) / 2);
    const placed = nodes.map<Placed>((node, i) => {
      const x = x0 + i * (nodeWidth + CHAIN_GAP);
      const link =
        i > 0
          ? {
              box: { left: x - CHAIN_GAP, top: NODE_H / 2 - 1, width: CHAIN_GAP, height: 2 },
              d: 'M0 .5H1',
            }
          : undefined;
      return { node, x, y: 0, link };
    });
    return { placed, nodeWidth };
  }

  const workers = count - 1;
  const nodeWidth =
    workers > 0
      ? clamp((width - (workers - 1) * 12) / workers, MIN_W, Math.min(MAX_W, width))
      : Math.min(MAX_W, width);
  const spacing = workers > 1 ? Math.min(nodeWidth + 24, (width - nodeWidth) / (workers - 1)) : 0;
  const rootCx = width / 2;
  const placed: Placed[] = [{ node: nodes[0], x: rootCx - nodeWidth / 2, y: 0 }];
  for (let j = 0; j < workers; j++) {
    const cx = rootCx + (j - (workers - 1) / 2) * spacing;
    const dx = cx - rootCx;
    const straight = Math.abs(dx) < 1;
    placed.push({
      node: nodes[j + 1],
      x: cx - nodeWidth / 2,
      y: NODE_H + ROW_GAP,
      link: {
        box: {
          left: straight ? rootCx - 1 : Math.min(rootCx, cx),
          top: NODE_H,
          width: straight ? 2 : Math.abs(dx),
          height: ROW_GAP,
        },
        d: straight ? 'M.5 0V1' : dx > 0 ? 'M0 0C0 .5 1 .5 1 1' : 'M1 0C1 .5 0 .5 0 1',
      },
    });
  }
  return { placed, nodeWidth };
}

/** One link: draws itself once mounted, retracts when told to. */
function Link({
  box,
  d,
  delay,
  retract,
}: {
  box: Box;
  d: string;
  delay: number;
  retract: boolean;
}) {
  const [drawn, setDrawn] = React.useState(false);
  React.useEffect(() => {
    const id = setTimeout(() => setDrawn(true), delay);
    return () => clearTimeout(id);
  }, [delay]);
  return (
    <svg
      className="ui-rt__link"
      viewBox="0 0 1 1"
      preserveAspectRatio="none"
      style={box}
      data-drawn={drawn && !retract ? '' : undefined}
      data-retract={retract || undefined}
      aria-hidden="true"
    >
      <path className="ui-rt__path" d={d} pathLength={1} />
    </svg>
  );
}

export function RunTree({
  nodes: initial,
  title = 'Fix the failing lane-report test',
  variant = 'Fan-out',
  onAdd,
  onRemove,
  className,
}: RunTreeProps) {
  const [nodes, setNodes] = React.useState<TreeNode[]>(
    () => initial ?? (variant === 'Pipeline' ? PIPELINE : FAN_OUT),
  );
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [retracting, setRetracting] = React.useState<string[]>([]);
  const [leaving, setLeaving] = React.useState<string[]>([]);
  const [width, setWidth] = React.useState<number | null>(null);
  const fieldRef = React.useRef<HTMLDivElement>(null);
  const timers = React.useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const detailId = React.useId();

  React.useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(field);
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const pool = AGENTS.filter((agent) => !nodes.some((node) => node.agentId === agent.id));

  function add() {
    const agent = pool[0];
    if (!agent) return;
    const node: TreeNode = {
      id: `${agent.id}-${Date.now().toString(36)}`,
      agentId: agent.id,
      task: SPAWN_TASKS[agent.id] ?? 'Picking up the next task',
      status: 'queued',
      fresh: true,
    };
    setNodes((list) => [...list, node]);
    onAdd?.(node);
  }

  function remove(id: string) {
    if (retracting.includes(id)) return;
    setRetracting((list) => [...list, id]);
    setOpenId((open) => (open === id ? null : open));
    onRemove?.(id);
    timers.current.push(
      setTimeout(() => setLeaving((list) => [...list, id]), LEAVE_MS),
      setTimeout(() => {
        setNodes((list) => list.filter((node) => node.id !== id));
        setRetracting((list) => list.filter((item) => item !== id));
        setLeaving((list) => list.filter((item) => item !== id));
      }, LEAVE_MS * 2),
    );
  }

  const { placed, nodeWidth } =
    width === null ? { placed: [], nodeWidth: MAX_W } : layout(variant, nodes, width);
  const running = nodes.filter((node) => node.status === 'running').length;
  const activeId = nodes.find(
    (node, i) => node.status === 'running' && (variant === 'Pipeline' || i > 0),
  )?.id;

  return (
    <div className={cn('ui-agent ui-rt', className)} data-variant={variant}>
      <KitStyles />
      <style href="ui-run-tree" precedence="ui-agent-block">
        {CSS}
      </style>
      <div className="ui-agent__card ui-rt__card">
        <div className="ui-rt__head">
          <span className="ui-agent__title ui-rt__title">{title}</span>
          <span className="ui-agent__meta">
            {variant === 'Pipeline' ? 'Pipeline' : 'Atlas · orchestrator'}
          </span>
        </div>

        <div className="ui-rt__stage">
          <div
            className="ui-rt__field"
            ref={fieldRef}
            style={{ '--w': `${nodeWidth}px` } as React.CSSProperties}
            data-dense={nodeWidth < 112 || undefined}
          >
            {placed.map(({ node, link }, i) => {
              if (!link) return null;
              const delay = node.fresh ? 60 : 120 + i * 90;
              return (
                <Link
                  key={node.id}
                  box={link.box}
                  d={link.d}
                  delay={delay}
                  retract={retracting.includes(node.id)}
                />
              );
            })}

            {placed.map(({ node, x, y, link }, i) => {
              const agent = findAgent(node.agentId);
              const badge = BADGE[node.status];
              const open = openId === node.id;
              const active = node.id === activeId;
              const delay = link ? (node.fresh ? 60 : 120 + i * 90) + 200 : 0;
              const detail = [
                i === 0
                  ? variant === 'Fan-out'
                    ? 'Root of the run'
                    : 'Starts the chain'
                  : `${variant === 'Fan-out' ? 'Spawned by' : 'Handed off by'} ${findAgent(placed[i - 1].node.agentId).name}`,
                node.tokens !== undefined ? `${formatTokens(node.tokens)} tokens` : null,
                node.costUsd !== undefined ? formatCost(node.costUsd) : null,
              ]
                .filter(Boolean)
                .join(' · ');
              return (
                <div
                  key={node.id}
                  className="ui-rt__node"
                  style={{ left: x, top: y, '--delay': `${delay}ms` } as React.CSSProperties}
                  data-status={node.status}
                  data-active={active || undefined}
                  data-open={open || undefined}
                  data-leaving={leaving.includes(node.id) || undefined}
                >
                  <button
                    type="button"
                    className="ui-rt__body"
                    onClick={() => setOpenId(open ? null : node.id)}
                    aria-expanded={open}
                    aria-controls={`${detailId}-${node.id}`}
                    data-inset-focus=""
                  >
                    <span className="ui-rt__row">
                      <PixelMark id={agent.id} color={agent.color} working={active} />
                      <span className="ui-rt__name">{agent.name}</span>
                    </span>
                    <span className="ui-rt__row2">
                      <span className="ui-rt__task">{node.task}</span>
                      <Badge status={badge.status}>{badge.label}</Badge>
                    </span>
                  </button>
                  {i > 0 && (
                    <Button
                      tone="quiet"
                      size="sm"
                      icon
                      className="ui-rt__x"
                      aria-label={`Remove ${agent.name}`}
                      onClick={() => remove(node.id)}
                    >
                      <Icon.X size={14} />
                    </Button>
                  )}
                  <Collapse open={open} id={`${detailId}-${node.id}`}>
                    <div className="ui-rt__detail">
                      <b>{agent.role}</b> · {detail}
                    </div>
                  </Collapse>
                </div>
              );
            })}
          </div>
        </div>

        <div className="ui-rt__foot">
          <span className="ui-agent__meta">
            {nodes.length} agents · {running} running
          </span>
          <Button tone="quiet" size="sm" onClick={add} disabled={pool.length === 0}>
            <Icon.Plus size={14} /> Add worker
          </Button>
        </div>
      </div>
    </div>
  );
}

export default RunTree;
