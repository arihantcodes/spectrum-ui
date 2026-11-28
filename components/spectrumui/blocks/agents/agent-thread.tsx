'use client';

import * as React from 'react';
import {
  Button,
  CheckGlyph,
  Chip,
  Icon,
  KitStyles,
  PixelMark,
  ShimmerText,
  Spinner,
  cn,
  findAgent,
  formatDuration,
  useElapsed,
  useReducedMotion,
} from './agent-kit';

/**
 * A conversation with an agent, without card chrome: your message in a quiet
 * block, the agent's answer under its pixel mark, and the tools it used as
 * chips between the paragraphs so the reader sees what happened where it
 * happened. `Streaming` plays the last reply in word by word behind a caret
 * and keeps a status row that says "Writing…" until it can say how long it took.
 */

const CSS = `
.ui-at { width: 100%; max-width: 560px; }
.ui-at__list { display: flex; flex-direction: column; gap: 16px; }
.ui-at__msg { animation: ui-rise 420ms var(--ui-ease) both; animation-delay: calc(var(--i, 0) * 60ms); min-width: 0; }
.ui-at__user { background: var(--ui-subtle); border-radius: var(--ui-radius-lg); padding: 10px 12px; }
.ui-at__who { font-weight: 500; color: var(--ui-ink); }
.ui-at__user p { margin-top: 2px; color: var(--ui-text); overflow-wrap: anywhere; }
.ui-at__head { display: flex; align-items: center; gap: 8px; height: 20px; }
.ui-at__time { font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); font-variant-numeric: tabular-nums; }
.ui-at__body { display: flex; flex-direction: column; gap: 8px; margin-top: 6px; padding-inline-start: 24px; color: var(--ui-text); }
.ui-at__body p { overflow-wrap: anywhere; }
.ui-at__code { font-family: var(--ui-mono); font-size: 12px; letter-spacing: 0; color: var(--ui-ink); }
.ui-at__tools { display: flex; flex-wrap: wrap; gap: 6px; }
.ui-at__tool { animation: ui-rise 320ms var(--ui-ease) both; }
.ui-at__tool .ui-agent__step-check { width: 12px; height: 12px; margin: 0 1px; }
.ui-at__tool .ui-agent__spinner { width: 12px; height: 12px; margin: 0 1px; }
.ui-at__tool-name { font-family: var(--ui-mono); letter-spacing: 0; color: var(--ui-ink); }
.ui-at__tool-arg { font-family: var(--ui-mono); letter-spacing: 0; font-weight: 400; color: var(--ui-muted); }
.ui-at__status {
  display: flex; align-items: center; gap: 8px; height: 24px; margin-top: 12px; padding-inline-start: 24px;
  font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); font-variant-numeric: tabular-nums;
}
.ui-at__status .ui-agent__btn { margin-inline-start: auto; }
.ui-at__done { animation: ui-fade 240ms ease both; }
@media (pointer: coarse) {
  .ui-at__status { height: 32px; }
}
@container (max-width: 440px) {
  .ui-at__body, .ui-at__status { padding-inline-start: 0; }
  .ui-at__tool-arg { display: none; }
}
`;

export type AgentThreadVariant = 'Thread' | 'Streaming';

export type ThreadPart =
  | { type: 'text'; text: string }
  | { type: 'tools'; tools: Array<{ name: string; arg?: string; status: 'done' | 'running' }> };

export interface ThreadMessage {
  id: string;
  role: 'user' | 'agent';
  agentId?: string;
  time: string;
  parts: ThreadPart[];
}

export interface AgentThreadProps {
  variant?: AgentThreadVariant;
  messages?: ThreadMessage[];
  /** Milliseconds per word while streaming. */
  wordMs?: number;
  /** How long the running tool spins before the reply starts, while streaming. */
  toolMs?: number;
  className?: string;
}

const DEFAULT_MESSAGES: ThreadMessage[] = [
  {
    id: 'u1',
    role: 'user',
    time: '14:02',
    parts: [
      {
        type: 'text',
        text: 'Fix the failing lane-report test. It started failing after the SLA config change on Tuesday.',
      },
    ],
  },
  {
    id: 'a1',
    role: 'agent',
    agentId: 'juniper',
    time: '14:02',
    parts: [
      { type: 'text', text: 'Reading the failing assertion and the report builder it calls.' },
      {
        type: 'tools',
        tools: [
          { name: 'read_file', arg: 'tests/lane-report.test.ts', status: 'done' },
          { name: 'grep', arg: 'breachSection', status: 'done' },
        ],
      },
      {
        type: 'text',
        text: 'The test expects a 24h grace window but `lib/sla.ts` now reads `GRACE` from config, where staging sets 48h. Running the suite to confirm before I touch anything.',
      },
      { type: 'tools', tools: [{ name: 'run_tests', arg: 'lane-report', status: 'running' }] },
    ],
  },
  {
    id: 'a2',
    role: 'agent',
    agentId: 'juniper',
    time: '14:03',
    parts: [
      {
        type: 'text',
        text: 'Confirmed: one assertion fails on the grace window. I kept the config value and updated the fixture in tests/lane-report.test.ts to build its expectation from GRACE rather than a literal, so the test follows the environment instead of pinning it. All 42 tests pass and reports/weekly-lanes.ts is unchanged.',
      },
    ],
  },
];

/** Renders `code` spans in a line of prose. */
function inline(text: string) {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, index) =>
    part.startsWith('`') && part.endsWith('`') && part.length > 2 ? (
      <code key={index} className="ui-at__code">
        {part.slice(1, -1)}
      </code>
    ) : (
      <React.Fragment key={index}>{part}</React.Fragment>
    ),
  );
}

export function AgentThread({
  variant = 'Thread',
  messages = DEFAULT_MESSAGES,
  wordMs = 40,
  toolMs = 1400,
  className,
}: AgentThreadProps) {
  const streaming = variant === 'Streaming';
  const reduced = useReducedMotion();
  const lastIndex = messages.length - 1;
  const last = messages[lastIndex];
  const words = React.useMemo(() => {
    const text = last.parts
      .filter((part): part is Extract<ThreadPart, { type: 'text' }> => part.type === 'text')
      .map((part) => part.text)
      .join(' ');
    return text.split(' ');
  }, [last]);

  const [run, setRun] = React.useState(0);
  const [toolsDone, setToolsDone] = React.useState(!streaming);
  const [count, setCount] = React.useState(0);
  const shown = !streaming || reduced ? words.length : count;
  const typingDone = toolsDone && shown >= words.length;
  const running = streaming && !typingDone;
  const elapsed = useElapsed(running);

  // The running tool finishes, then the reply starts.
  React.useEffect(() => {
    if (!streaming || toolsDone) return;
    const id = setTimeout(() => setToolsDone(true), toolMs);
    return () => clearTimeout(id);
  }, [streaming, toolsDone, toolMs, run]);

  // Words arrive one at a time; the caret rests a beat at the end of a sentence.
  const paused = count > 0 && count < words.length && /[.!?:]$/.test(words[count - 1]);
  React.useEffect(() => {
    if (!streaming || reduced || !toolsDone || count >= words.length) return;
    const id = setTimeout(() => setCount((c) => c + 1), paused ? 360 : wordMs);
    return () => clearTimeout(id);
  }, [streaming, reduced, toolsDone, count, words.length, wordMs, paused]);

  function replay() {
    setToolsDone(false);
    setCount(0);
    setRun((r) => r + 1);
  }

  return (
    <div
      className={cn('ui-agent ui-at', className)}
      data-variant={variant}
      data-live={running || undefined}
    >
      <KitStyles />
      <style href="ui-agent-thread" precedence="ui-agent-block">
        {CSS}
      </style>

      <ol className="ui-at__list" key={run}>
        {messages.map((message, index) => {
          const isLast = index === lastIndex;
          if (streaming && isLast && !toolsDone) return null;
          const agent = message.role === 'agent' ? findAgent(message.agentId ?? 'juniper') : null;
          const typing = streaming && isLast && !typingDone;
          return (
            <li
              key={message.id}
              className={cn('ui-at__msg', message.role === 'user' && 'ui-at__user')}
              style={{ '--i': streaming && isLast ? 0 : index } as React.CSSProperties}
              data-role={message.role}
              data-typing={typing && !paused ? '' : undefined}
            >
              {message.role === 'user' ? (
                <>
                  <span className="ui-at__who">You</span>
                  {message.parts.map(
                    (part, p) => part.type === 'text' && <p key={p}>{inline(part.text)}</p>,
                  )}
                </>
              ) : (
                <>
                  <div className="ui-at__head">
                    <PixelMark id={agent!.id} color={agent!.color} working={typing} />
                    <span className="ui-at__who">{agent!.name}</span>
                    <span className="ui-at__time">{message.time}</span>
                  </div>
                  <div className="ui-at__body">
                    {streaming && isLast ? (
                      <p>
                        {inline(words.slice(0, shown).join(' '))}
                        {!typingDone && <span className="ui-agent__caret" aria-hidden="true" />}
                      </p>
                    ) : (
                      message.parts.map((part, p) =>
                        part.type === 'text' ? (
                          <p key={p}>{inline(part.text)}</p>
                        ) : (
                          <span key={p} className="ui-at__tools">
                            {part.tools.map((tool) => {
                              const live = streaming && !toolsDone && tool.status === 'running';
                              return (
                                <Chip
                                  key={tool.name + (tool.arg ?? '')}
                                  className="ui-at__tool"
                                  data-status={live ? 'running' : 'done'}
                                >
                                  {live ? <Spinner /> : <CheckGlyph key="done" />}
                                  <span className="ui-at__tool-name">{tool.name}</span>
                                  {tool.arg && <span className="ui-at__tool-arg">{tool.arg}</span>}
                                </Chip>
                              );
                            })}
                          </span>
                        ),
                      )
                    )}
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ol>

      {streaming && (
        <div className="ui-at__status" role="status" aria-live="polite">
          {running ? (
            <ShimmerText text="Writing…" />
          ) : (
            <span className="ui-at__done" key="done">
              Done in {formatDuration(elapsed)}
            </span>
          )}
          {!running && (
            <Button tone="quiet" size="sm" onClick={replay}>
              <Icon.Refresh size={14} /> Replay
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

export default AgentThread;
