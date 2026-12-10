'use client';

import * as React from 'react';
import { Button, Icon, KitStyles, PixelMark, cn, findAgent } from './agent-kit';

/**
 * An agent's proposed changes, shown in the text they would change. A
 * deletion is muted and struck through in the agent's colour; an insertion
 * sits on a 12% wash of that colour with an underline offset below the
 * baseline, so a reader sees who proposed what without a legend. Each hunk
 * can be accepted or rejected on its own — accepting lets the deletion leave
 * and the insertion settle into plain text, rejecting does the reverse — and
 * the footer swaps in place to a tally once every hunk is resolved.
 */

const CSS = `
.ui-se { width: 100%; max-width: 560px; }
.ui-se__card { padding: 14px 16px 16px; }
.ui-se__head { display: flex; align-items: center; gap: 8px; min-height: 20px; margin-bottom: 10px; }
.ui-se__who { color: var(--ui-ink); font-weight: 500; }
.ui-se__who span { font-weight: 400; color: var(--ui-muted); }
.ui-se__file { margin-inline-start: auto; font-family: var(--ui-mono); font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }

/* Prose */
.ui-se__prose { color: var(--ui-text); font-size: 13.5px; line-height: 24px; letter-spacing: -0.006em; overflow-wrap: anywhere; }
.ui-se__hunk { position: relative; }
.ui-se__del, .ui-se__ins {
  border-radius: calc(var(--ui-radius-sm) - 2px); padding: 1px 0; -webkit-box-decoration-break: clone; box-decoration-break: clone;
  transition: background-color 160ms ease, color 160ms ease, text-decoration-color 160ms ease;
}
.ui-se__del {
  color: var(--ui-muted); text-decoration: line-through; text-decoration-thickness: 1.5px;
  text-decoration-color: var(--agent);
}
.ui-se__ins {
  color: var(--ui-ink); background: color-mix(in srgb, var(--agent) 12%, transparent);
  text-decoration: underline; text-decoration-thickness: 1.5px; text-underline-offset: 4px;
  text-decoration-color: var(--agent);
}
.ui-se__hunk[data-status="accepted"] .ui-se__ins,
.ui-se__hunk[data-status="rejected"] .ui-se__del { background: transparent; color: inherit; text-decoration-color: transparent; }
.ui-se__prose .ui-se__acts { display: inline-block; width: 0; height: 0; vertical-align: top; position: relative; overflow: visible; }
.ui-se__tools {
  position: absolute; display: flex; gap: 2px; padding: 2px; z-index: 2;
  background: var(--ui-overlay); border-radius: var(--ui-radius); box-shadow: var(--ui-shadow-popover);
  opacity: 0; transform: translateY(2px); pointer-events: none;
  transition: opacity 150ms ease, transform 150ms var(--ui-ease);
}
.ui-se__prose .ui-se__tools { left: 0; top: -32px; }
.ui-se__tools .ui-agent__btn[data-tone="danger"] { color: var(--ui-muted); }

/* Code */
.ui-se__code { font-family: var(--ui-mono); font-size: 12px; line-height: 20px; letter-spacing: 0; color: var(--ui-text); border-radius: calc(var(--ui-radius-lg) - 2px); background: var(--ui-subtle); padding: 6px 0; overflow: hidden; }
.ui-se__code .ui-se__hunk { display: block; }
.ui-se__line { display: grid; grid-template-columns: 36px 1fr; height: 20px; align-items: center; white-space: pre; }
.ui-se__num { text-align: end; padding-inline-end: 12px; color: var(--ui-placeholder); font-variant-numeric: tabular-nums; }
.ui-se__src { padding-inline-end: 72px; overflow: hidden; text-overflow: ellipsis; }
.ui-se__code .ui-se__del, .ui-se__code .ui-se__ins { border-radius: calc(var(--ui-radius-sm) - 3px); padding: 0 2px; margin-inline-start: -2px; }
.ui-se__code .ui-se__ins { text-underline-offset: 3px; }
.ui-se__code .ui-se__tools { right: 8px; top: 2px; }

.ui-se__foot { display: flex; align-items: center; gap: 8px; height: 28px; margin-top: 12px; }
.ui-se__foot-text { flex: 1; min-width: 0; color: var(--ui-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-variant-numeric: tabular-nums; }
.ui-se__foot-text b { font-weight: 500; color: var(--ui-ink); }
.ui-se__foot[data-done] { animation: ui-rise 320ms var(--ui-ease) both; }

@media (pointer: coarse) {
  .ui-se__hunk .ui-se__tools { opacity: 1; transform: none; pointer-events: auto; }
  .ui-se__code .ui-se__tools { top: -2px; }
}
@container (max-width: 480px) {
  .ui-se__file { display: none; }
  .ui-se__prose { font-size: 13px; line-height: 22px; }
  .ui-se__foot-text span { display: none; }
}
@media (hover: hover) {
  .ui-se__hunk:hover .ui-se__ins { background: color-mix(in srgb, var(--agent) 22%, transparent); }
  .ui-se__hunk:hover .ui-se__tools, .ui-se__hunk:focus-within .ui-se__tools { opacity: 1; transform: none; pointer-events: auto; }
  .ui-se__tools .ui-agent__btn[data-tone="quiet"]:hover { color: var(--ui-success); background: var(--ui-success-soft); }
  .ui-se__tools .ui-agent__btn[data-tone="danger"]:hover { color: var(--ui-danger); }
}
`;

export type SuggestedEditVariant = 'Prose' | 'Code';

export interface EditHunk {
  id: string;
  /** Text the agent wants removed. */
  del?: string;
  /** Text the agent wants added. */
  ins?: string;
}

/** A plain string is unchanged text (a sentence fragment, or one code line). */
export type EditPiece = string | EditHunk;

export interface SuggestedEditProps {
  agentId?: string;
  /** Unchanged text and hunks in document order. Defaults depend on `variant`. */
  pieces?: EditPiece[];
  /** File shown in the header. */
  file?: string;
  variant?: SuggestedEditVariant;
  onResolve?: (id: string, decision: 'accepted' | 'rejected') => void;
  className?: string;
}

const PROSE: EditPiece[] = [
  'The weekly lane report ',
  {
    id: 'cutoff',
    del: 'flags any lane that is more than 24 hours late',
    ins: 'flags a lane once it passes the grace window in config/sla.ts',
  },
  ', so staging and production agree on what counts as a breach. The failing test ',
  {
    id: 'hardcoded',
    del: 'assumed a fixed 24-hour cutoff',
    ins: 'now reads GRACE_HOURS from config',
  },
  ' instead of hard-coding it.',
];

const CODE: EditPiece[] = [
  'export function breachSection(lanes: Lane[], now = Date.now()) {',
  {
    id: 'grace',
    del: '  const grace = 24 * 60 * 60 * 1000;',
    ins: '  const grace = GRACE_HOURS * HOUR;',
  },
  '  return lanes',
  '    .filter((lane) => now - lane.eta > grace)',
  {
    id: 'map',
    del: '    .map((lane) => lane.id);',
    ins: '    .map((lane) => ({ lane: lane.id, over: now - lane.eta - grace }));',
  },
  '}',
];

type HunkStatus = 'open' | 'accepted' | 'rejected';
type HunkState = { status: HunkStatus; gone: boolean };

function isHunk(piece: EditPiece): piece is EditHunk {
  return typeof piece !== 'string';
}

export function SuggestedEdit({
  agentId = 'sable',
  pieces,
  file,
  variant = 'Prose',
  onResolve,
  className,
}: SuggestedEditProps) {
  const agent = findAgent(agentId);
  const code = variant === 'Code';
  const list = pieces ?? (code ? CODE : PROSE);
  const fileName = file ?? (code ? 'lib/sla.ts' : 'docs/lane-report.md');
  const hunks = list.filter(isHunk);

  const [states, setStates] = React.useState<Record<string, HunkState>>({});
  const timers = React.useRef<Array<ReturnType<typeof setTimeout>>>([]);
  React.useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  function stateOf(id: string): HunkState {
    return states[id] ?? { status: 'open', gone: false };
  }

  function resolve(id: string, status: 'accepted' | 'rejected') {
    if (stateOf(id).status !== 'open') return;
    onResolve?.(id, status);
    setStates((prev) => ({ ...prev, [id]: { status, gone: false } }));
    timers.current.push(
      setTimeout(() => {
        setStates((prev) => ({ ...prev, [id]: { status, gone: true } }));
      }, 280),
    );
  }

  function resolveAll(status: 'accepted' | 'rejected') {
    hunks.forEach((hunk) => resolve(hunk.id, status));
  }

  function reset() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setStates({});
  }

  const accepted = hunks.filter((hunk) => stateOf(hunk.id).status === 'accepted').length;
  const rejected = hunks.filter((hunk) => stateOf(hunk.id).status === 'rejected').length;
  const settled = accepted + rejected === hunks.length && hunks.length > 0;

  function renderHunk(hunk: EditHunk) {
    const state = stateOf(hunk.id);
    const delLeaving = state.status === 'accepted' && !state.gone;
    const insLeaving = state.status === 'rejected' && !state.gone;
    const showDel = hunk.del !== undefined && !(state.status === 'accepted' && state.gone);
    const showIns = hunk.ins !== undefined && !(state.status === 'rejected' && state.gone);
    const tools = state.status === 'open' && (
      <span className="ui-se__acts">
        <span className="ui-se__tools" role="group" aria-label="This change">
          <Button
            tone="quiet"
            size="sm"
            icon
            aria-label="Accept change"
            onClick={() => resolve(hunk.id, 'accepted')}
          >
            <Icon.Check size={14} />
          </Button>
          <Button
            tone="danger"
            size="sm"
            icon
            aria-label="Reject change"
            onClick={() => resolve(hunk.id, 'rejected')}
          >
            <Icon.X size={14} />
          </Button>
        </span>
      </span>
    );

    if (code) {
      return (
        <span key={hunk.id} className="ui-se__hunk" data-status={state.status}>
          {showDel && (
            <span className="ui-se__line" data-kind="del" data-leaving={delLeaving || undefined}>
              <span className="ui-se__num" aria-hidden="true">
                {state.status === 'rejected' ? lineNumber(hunk.id, 'del') : ''}
              </span>
              <span className="ui-se__src">
                <del className="ui-se__del">{hunk.del}</del>
              </span>
            </span>
          )}
          {showIns && (
            <span className="ui-se__line" data-kind="ins" data-leaving={insLeaving || undefined}>
              <span className="ui-se__num" aria-hidden="true">
                {state.status === 'rejected' ? '' : lineNumber(hunk.id, 'ins')}
              </span>
              <span className="ui-se__src">
                <ins className="ui-se__ins">{hunk.ins}</ins>
              </span>
            </span>
          )}
          {tools}
        </span>
      );
    }

    return (
      <span key={hunk.id} className="ui-se__hunk" data-status={state.status}>
        {tools}
        {showDel && (
          <del className="ui-se__del" data-leaving={delLeaving || undefined}>
            {hunk.del}
          </del>
        )}
        {showDel && showIns && ' '}
        {showIns && (
          <ins className="ui-se__ins" data-leaving={insLeaving || undefined}>
            {hunk.ins}
          </ins>
        )}
      </span>
    );
  }

  // Line numbers count the lines that end up in the file: plain lines,
  // insertions unless rejected, deletions only once rejected.
  const numbers = new Map<string, number>();
  if (code) {
    let n = 1;
    list.forEach((piece, index) => {
      if (!isHunk(piece)) {
        numbers.set(`plain:${index}`, n++);
        return;
      }
      const state = stateOf(piece.id);
      if (state.status === 'rejected') {
        if (piece.del !== undefined) numbers.set(`${piece.id}:del`, n++);
      } else if (piece.ins !== undefined) {
        numbers.set(`${piece.id}:ins`, n++);
      }
    });
  }
  function lineNumber(id: string, side: 'del' | 'ins') {
    return numbers.get(`${id}:${side}`) ?? '';
  }

  return (
    <div
      className={cn('ui-agent ui-se', className)}
      data-variant={variant}
      data-settled={settled || undefined}
      style={{ '--agent': agent.color } as React.CSSProperties}
    >
      <KitStyles />
      <style href="ui-suggested-edit" precedence="ui-agent-block">
        {CSS}
      </style>
      <div className="ui-agent__card ui-se__card">
        <div className="ui-se__head">
          <PixelMark id={agent.id} color={agent.color} />
          <span className="ui-se__who">
            {agent.name} <span>· {agent.role}</span>
          </span>
          <span className="ui-se__file">{fileName}</span>
        </div>

        {code ? (
          <div className="ui-se__code">
            {list.map((piece, index) =>
              isHunk(piece) ? (
                renderHunk(piece)
              ) : (
                <span key={index} className="ui-se__line">
                  <span className="ui-se__num" aria-hidden="true">
                    {numbers.get(`plain:${index}`)}
                  </span>
                  <span className="ui-se__src">{piece}</span>
                </span>
              ),
            )}
          </div>
        ) : (
          <p className="ui-se__prose">
            {list.map((piece, index) =>
              isHunk(piece) ? (
                renderHunk(piece)
              ) : (
                <React.Fragment key={index}>{piece}</React.Fragment>
              ),
            )}
          </p>
        )}

        {settled ? (
          <div className="ui-se__foot" data-done key="done" role="status">
            <span className="ui-se__foot-text">
              <b>{accepted} accepted</b> · {rejected} rejected
            </span>
            <Button tone="quiet" size="sm" onClick={reset}>
              <Icon.Refresh size={14} /> Reset
            </Button>
          </div>
        ) : (
          <div className="ui-se__foot" key="open">
            <span className="ui-se__foot-text">
              <b>{agent.name}</b> suggests {hunks.length - accepted - rejected}{' '}
              {hunks.length - accepted - rejected === 1 ? 'change' : 'changes'}
              {accepted + rejected > 0 && (
                <span>
                  {' '}
                  · {accepted} accepted · {rejected} rejected
                </span>
              )}
            </span>
            <Button tone="quiet" onClick={() => resolveAll('rejected')}>
              Reject all
            </Button>
            <Button tone="primary" onClick={() => resolveAll('accepted')}>
              Accept all
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

export default SuggestedEdit;
