'use client';

import * as React from 'react';
import { Badge, Button, Icon, KitStyles, cn, formatTokens } from './agent-kit';

/**
 * How much of the context window is spent. One 4px track, the figure in
 * tabular digits, and a line that says when the agent will compact — a badge
 * appears only when the limit is close. `Breakdown` splits the same track into
 * what is taking the room, in four opacities of one ink rather than four hues.
 * The buttons are the demo: add tokens to watch the fill glide and the badge
 * arrive, compact to watch it fall and the second line swap in place.
 */

const CSS = `
.ui-cm {
  --ui-cm-system: .88; --ui-cm-tools: .6; --ui-cm-messages: .4; --ui-cm-files: .2;
  width: 100%; max-width: 480px;
}
.ui-cm__card { padding: 14px 16px 16px; }
.ui-cm__row { display: flex; align-items: center; gap: 8px; height: 20px; }
.ui-cm__figure { margin-inline-start: auto; font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ui-cm__row .ui-agent__badge { animation: ui-rise 320ms var(--ui-ease) both; }
.ui-cm__track { display: flex; height: 4px; margin-top: 10px; border-radius: 999px; background: var(--ui-subtle-strong); overflow: hidden; }
.ui-cm__fill { height: 100%; border-radius: 999px; background: var(--ui-ink); transition: width 240ms var(--ui-ease); }
.ui-cm__seg { height: 100%; background: var(--ui-ink); transition: width 240ms var(--ui-ease); }
.ui-cm__seg[data-key="system"], .ui-cm__swatch[data-key="system"] { opacity: var(--ui-cm-system); }
.ui-cm__seg[data-key="tools"], .ui-cm__swatch[data-key="tools"] { opacity: var(--ui-cm-tools); }
.ui-cm__seg[data-key="messages"], .ui-cm__swatch[data-key="messages"] { opacity: var(--ui-cm-messages); }
.ui-cm__seg[data-key="files"], .ui-cm__swatch[data-key="files"] { opacity: var(--ui-cm-files); }
.ui-cm__sub { display: grid; height: 16px; margin-top: 8px; font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); font-variant-numeric: tabular-nums; }
.ui-cm__sub > span { grid-area: 1 / 1; animation: ui-fade 240ms ease both; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-cm__legend { display: flex; flex-direction: column; gap: 4px; margin-top: 12px; }
.ui-cm__item { display: grid; grid-template-columns: 8px 1fr auto 40px; align-items: center; column-gap: 8px; height: 20px; font-size: 12.5px; line-height: 20px; letter-spacing: 0; }
.ui-cm__swatch { width: 8px; height: 8px; border-radius: var(--ui-radius-sm); background: var(--ui-ink); }
.ui-cm__label { color: var(--ui-text); min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-cm__tokens { color: var(--ui-ink); font-variant-numeric: tabular-nums; }
.ui-cm__pct { color: var(--ui-muted); font-variant-numeric: tabular-nums; text-align: end; }
.ui-cm__foot { display: flex; align-items: center; gap: 8px; margin-top: 14px; }
.ui-cm__foot .ui-agent__btn[data-tone="secondary"] { margin-inline-start: auto; }
@media (pointer: coarse) {
  .ui-cm__foot { margin-top: 16px; }
}
@container (max-width: 400px) {
  .ui-cm__item { grid-template-columns: 8px 1fr auto; }
  .ui-cm__pct { display: none; }
}
`;

export type ContextMeterVariant = 'Meter' | 'Breakdown';

export type ContextKey = 'system' | 'tools' | 'messages' | 'files';
export type ContextUsage = Record<ContextKey, number>;

export interface ContextMeterProps {
  variant?: ContextMeterVariant;
  /** Tokens by source. The meter shows their sum. */
  usage?: ContextUsage;
  limit?: number;
  compactAt?: number;
  /** Tokens the demo button adds. */
  step?: number;
  onCompact?: () => void;
  className?: string;
}

const LABELS: Record<ContextKey, string> = {
  system: 'System prompt',
  tools: 'Tool results',
  messages: 'Messages',
  files: 'Files',
};
const KEYS: ContextKey[] = ['system', 'tools', 'messages', 'files'];

const DEFAULT_USAGE: ContextUsage = { system: 12400, tools: 31800, messages: 27600, files: 12400 };

export function ContextMeter({
  variant = 'Meter',
  usage: initial = DEFAULT_USAGE,
  limit = 200_000,
  compactAt = 180_000,
  step = 20_000,
  onCompact,
  className,
}: ContextMeterProps) {
  const [usage, setUsage] = React.useState<ContextUsage>(initial);
  const [freed, setFreed] = React.useState<number | null>(null);
  const [badgeLeaving, setBadgeLeaving] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const used = KEYS.reduce((sum, key) => sum + usage[key], 0);
  const ratio = Math.min(used / limit, 1);
  const near = ratio > 0.85;
  const free = Math.max(0, Math.round((1 - ratio) * 100));

  function add() {
    const room = limit - used;
    if (room <= 0) return;
    setFreed(null);
    setUsage((u) => ({ ...u, messages: u.messages + Math.min(step, room) }));
  }

  function compact() {
    const tools = Math.round(usage.tools * 0.7);
    const messages = Math.round(usage.messages * 0.68);
    const amount = tools + messages;
    if (amount <= 0) return;
    onCompact?.();
    const after = (used - amount) / limit;
    if (near && after <= 0.85) {
      setBadgeLeaving(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setBadgeLeaving(false), 280);
    }
    setUsage((u) => ({ ...u, tools: u.tools - tools, messages: u.messages - messages }));
    setFreed(amount);
  }

  return (
    <div
      className={cn('ui-agent ui-cm', className)}
      data-variant={variant}
      data-status={near ? 'near' : undefined}
    >
      <KitStyles />
      <style href="ui-context-meter" precedence="ui-agent-block">
        {CSS}
      </style>
      <div className="ui-agent__card ui-cm__card">
        <div className="ui-cm__row">
          <span className="ui-agent__title">Context</span>
          {(near || badgeLeaving) && (
            <Badge status="needs-you" dot data-leaving={badgeLeaving && !near ? '' : undefined}>
              Near limit
            </Badge>
          )}
          <span className="ui-cm__figure">
            {formatTokens(used)} / {formatTokens(limit)} tokens
          </span>
        </div>

        <div
          className="ui-cm__track"
          role="meter"
          aria-label="Context used"
          aria-valuemin={0}
          aria-valuemax={limit}
          aria-valuenow={used}
          aria-valuetext={`${formatTokens(used)} of ${formatTokens(limit)} tokens`}
        >
          {variant === 'Breakdown' ? (
            KEYS.map((key) => (
              <span
                key={key}
                className="ui-cm__seg"
                data-key={key}
                style={{ width: `${(usage[key] / limit) * 100}%` }}
              />
            ))
          ) : (
            <span className="ui-cm__fill" style={{ width: `${ratio * 100}%` }} />
          )}
        </div>

        <div className="ui-cm__sub" role="status" aria-live="polite">
          {freed !== null ? (
            <span key="freed">Compacted · freed {formatTokens(freed)}</span>
          ) : (
            <span key="plan">
              Compacts at {formatTokens(compactAt)} · {free}% free
            </span>
          )}
        </div>

        {variant === 'Breakdown' && (
          <ul className="ui-cm__legend">
            {KEYS.map((key) => (
              <li key={key} className="ui-cm__item">
                <span className="ui-cm__swatch" data-key={key} aria-hidden="true" />
                <span className="ui-cm__label">{LABELS[key]}</span>
                <span className="ui-cm__tokens">{formatTokens(usage[key])}</span>
                <span className="ui-cm__pct">{Math.round((usage[key] / used) * 100)}%</span>
              </li>
            ))}
          </ul>
        )}

        <div className="ui-cm__foot">
          <Button tone="quiet" size="sm" onClick={add} disabled={used >= limit}>
            <Icon.Plus size={14} /> Add {formatTokens(step)}
          </Button>
          <Button tone="secondary" size="sm" onClick={compact}>
            Compact
          </Button>
        </div>
      </div>
    </div>
  );
}

export default ContextMeter;
