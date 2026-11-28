'use client';

import * as React from 'react';
import { Button, CheckGlyph, Icon, Kbd, KitStyles, PixelMark, cn, findAgent } from './agent-kit';

/**
 * The small ask: an agent wants to touch one file and the run pauses on a
 * single 40px row until you answer. `Inline` puts the three answers on the
 * row itself and swaps the text in place once chosen, so nothing moves.
 * `Popover` hangs the same three answers off the tool chip as a menu — one
 * highlight glides between rows on hover and arrow keys, number keys and
 * Enter choose, Escape closes.
 */

const CSS = `
.ui-pp { width: 100%; max-width: 520px; position: relative; }
.ui-pp[data-variant="Popover"] { min-height: 144px; }
.ui-pp__row {
  display: flex; align-items: center; gap: 8px; height: 40px; padding: 0 12px;
  background: var(--ui-surface); border-radius: var(--ui-radius-lg); box-shadow: var(--ui-shadow-card);
}
.ui-pp__ask { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0; }
.ui-pp__text { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--ui-text); }
.ui-pp__text b { font-weight: 500; color: var(--ui-ink); }
.ui-pp__path { font-family: var(--ui-mono); font-size: 12.5px; letter-spacing: 0; color: var(--ui-ink); }
.ui-pp__actions { display: flex; align-items: center; gap: 4px; flex: none; }
.ui-pp__receipt { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0; animation: ui-rise 320ms var(--ui-ease) both; }
.ui-pp__status { display: grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; flex: none; }
.ui-pp__status[data-status="allowed"] { background: var(--ui-success-soft); color: var(--ui-success); }
.ui-pp__status[data-status="denied"] { background: var(--ui-danger-soft); color: var(--ui-danger); }
.ui-pp__status svg { animation: ui-pop 460ms var(--ui-spring) both; }
.ui-pp__status .ui-agent__step-check { width: 12px; height: 12px; }
.ui-pp__receipt-text { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-weight: 500; color: var(--ui-ink); }
.ui-pp__receipt-text span { font-weight: 400; color: var(--ui-muted); }
.ui-pp__receipt .ui-agent__btn { margin-inline-start: auto; }

/* Popover */
.ui-pp__anchor { position: relative; flex: none; }
.ui-pp__chip { cursor: pointer; }
.ui-pp__chip[aria-expanded="true"] { background: var(--ui-subtle-strong); color: var(--ui-ink); }
.ui-pp__chip .ui-agent__chevron { width: 12px; height: 12px; }
.ui-pp__menu {
  position: absolute; top: calc(100% + 6px); left: 0; width: 224px; z-index: 6;
}
.ui-pp__list { position: relative; display: flex; flex-direction: column; }
.ui-pp__glide {
  position: absolute; left: 0; right: 0; height: 28px; top: calc(var(--row) * 28px);
  border-radius: var(--ui-radius-sm); background: var(--ui-subtle-strong);
  transition: top 220ms var(--ui-ease), opacity 140ms ease; pointer-events: none;
}
.ui-pp__glide[data-off] { opacity: 0; }
.ui-pp__item {
  position: relative; z-index: 1; display: flex; align-items: center; gap: 8px; height: 28px; padding: 0 8px;
  border-radius: var(--ui-radius-sm); color: var(--ui-ink); font-weight: 500; text-align: start; width: 100%;
}
.ui-pp__item[data-tone="danger"] { color: var(--ui-danger); }
.ui-pp__item .ui-agent__kbd { margin-inline-start: auto; }
.ui-pp__item:focus-visible { outline-offset: -2px; }
.ui-pp__hint { font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); white-space: nowrap; }

@media (pointer: coarse) {
  .ui-pp__item { height: 36px; }
  .ui-pp__glide { height: 36px; top: calc(var(--row) * 36px); }
  .ui-pp[data-variant="Popover"] { min-height: 168px; }
}
@container (max-width: 440px) {
  .ui-pp__text span.ui-pp__verb { display: none; }
  .ui-pp__hint { display: none; }
  .ui-pp__receipt-text span { display: none; }
}
@media (hover: hover) {
  .ui-pp__chip:hover { background: var(--ui-subtle-strong); color: var(--ui-ink); }
}
`;

export type PermissionPromptVariant = 'Inline' | 'Popover';
export type PermissionDecision = 'once' | 'always' | 'deny';

export interface PermissionPromptProps {
  agentId?: string;
  /** The verb, as in "wants to read". */
  action?: string;
  /** The resource the agent wants, shown in mono. */
  path?: string;
  /** Tool name on the chip in `Popover`. */
  tool?: string;
  variant?: PermissionPromptVariant;
  /** `Popover` only: whether the menu starts open. */
  defaultOpen?: boolean;
  onDecide?: (decision: PermissionDecision) => void;
  className?: string;
}

const CHOICES: Array<{
  id: PermissionDecision;
  label: string;
  key: string;
  tone?: 'danger';
}> = [
  { id: 'once', label: 'Allow once', key: '1' },
  { id: 'always', label: 'Always allow', key: '2' },
  { id: 'deny', label: 'Deny', key: '3', tone: 'danger' },
];

const RECEIPT: Record<PermissionDecision, string> = {
  once: 'Allowed once',
  always: 'Always allowed',
  deny: 'Denied',
};

export function PermissionPrompt({
  agentId = 'juniper',
  action = 'read',
  path = '~/.ssh/config',
  tool = 'read_file',
  variant = 'Inline',
  defaultOpen = true,
  onDecide,
  className,
}: PermissionPromptProps) {
  const agent = findAgent(agentId);
  const popover = variant === 'Popover';

  const [decision, setDecision] = React.useState<PermissionDecision | null>(null);
  const [leaving, setLeaving] = React.useState(false);
  const [open, setOpen] = React.useState(popover && defaultOpen);
  const [menuLeaving, setMenuLeaving] = React.useState(false);
  const [active, setActive] = React.useState(0);

  const root = React.useRef<HTMLDivElement>(null);
  const chip = React.useRef<HTMLButtonElement>(null);
  const items = React.useRef<Array<HTMLButtonElement | null>>([]);
  const timers = React.useRef<Array<ReturnType<typeof setTimeout>>>([]);
  React.useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  function later(fn: () => void, ms = 280) {
    timers.current.push(setTimeout(fn, ms));
  }

  function closeMenu() {
    if (!open || menuLeaving) return;
    setMenuLeaving(true);
    later(() => {
      setOpen(false);
      setMenuLeaving(false);
    });
  }

  function openMenu() {
    if (open || menuLeaving) return;
    setActive(0);
    setOpen(true);
    requestAnimationFrame(() => items.current[0]?.focus());
  }

  function decide(next: PermissionDecision) {
    if (leaving || decision) return;
    onDecide?.(next);
    if (popover) {
      closeMenu();
      setDecision(next);
      chip.current?.focus();
      return;
    }
    setLeaving(true);
    later(() => {
      setDecision(next);
      setLeaving(false);
    });
  }

  function askAgain() {
    setDecision(null);
    if (popover) openMenu();
  }

  // Click anywhere outside the block closes the menu.
  React.useEffect(() => {
    if (!open) return;
    function onDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) {
        setMenuLeaving(true);
        timers.current.push(
          setTimeout(() => {
            setOpen(false);
            setMenuLeaving(false);
          }, 280),
        );
      }
    }
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  function onMenuKeyDown(event: React.KeyboardEvent) {
    const n = CHOICES.length;
    let next: number | null = null;
    if (event.key === 'ArrowDown') next = (active + 1) % n;
    else if (event.key === 'ArrowUp') next = (active - 1 + n) % n;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = n - 1;
    else if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu();
      chip.current?.focus();
      return;
    } else if (event.key === 'Tab') {
      closeMenu();
      return;
    } else {
      const hit = CHOICES.findIndex((choice) => choice.key === event.key);
      if (hit >= 0) {
        event.preventDefault();
        decide(CHOICES[hit].id);
      }
      return;
    }
    event.preventDefault();
    setActive(next);
    items.current[next]?.focus();
  }

  const menuId = React.useId();

  const receipt = decision && (
    <div className="ui-pp__receipt" role="status">
      <span
        className="ui-pp__status"
        data-status={decision === 'deny' ? 'denied' : 'allowed'}
        aria-hidden="true"
      >
        {decision === 'deny' ? <Icon.X size={12} strokeWidth={2} /> : <CheckGlyph />}
      </span>
      <span className="ui-pp__receipt-text">
        {RECEIPT[decision]} <span>· {path}</span>
      </span>
      <Button tone="quiet" size="sm" onClick={askAgain}>
        <Icon.Refresh size={14} /> Ask again
      </Button>
    </div>
  );

  return (
    <div
      ref={root}
      className={cn('ui-agent ui-pp', className)}
      data-variant={variant}
      data-status={decision ?? 'pending'}
      data-open={open || undefined}
    >
      <KitStyles />
      <style href="ui-permission-prompt" precedence="ui-agent-block">
        {CSS}
      </style>
      <div className="ui-pp__row">
        <PixelMark id={agent.id} color={agent.color} working={!decision} />

        {!popover &&
          (decision ? (
            receipt
          ) : (
            <div className="ui-pp__ask" data-leaving={leaving || undefined}>
              <span className="ui-pp__text">
                <b>{agent.name}</b> <span className="ui-pp__verb">wants to</span> {action}{' '}
                <span className="ui-pp__path">{path}</span>
              </span>
              <span className="ui-pp__actions">
                <Button tone="secondary" size="sm" onClick={() => decide('once')}>
                  Allow once
                </Button>
                <Button tone="secondary" size="sm" onClick={() => decide('always')}>
                  Always allow
                </Button>
                <Button tone="danger" size="sm" onClick={() => decide('deny')}>
                  Deny
                </Button>
              </span>
            </div>
          ))}

        {popover && (
          <>
            <span className="ui-pp__text" style={{ flex: 'none' }}>
              <b>{agent.name}</b> <span className="ui-pp__verb">wants to use</span>
            </span>
            <span className="ui-pp__anchor">
              <button
                ref={chip}
                type="button"
                className="ui-agent__chip ui-pp__chip"
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? menuId : undefined}
                onClick={() => (open ? closeMenu() : openMenu())}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown' && !open) {
                    event.preventDefault();
                    openMenu();
                  }
                }}
              >
                <Icon.File size={14} />
                <span className="ui-agent__mono">{tool}</span>
                <Icon.ChevronDown className="ui-agent__chevron" data-open={open || undefined} />
              </button>
              {open && (
                <div
                  id={menuId}
                  className="ui-agent__popover ui-pp__menu"
                  role="menu"
                  aria-label={`${agent.name} wants to ${action} ${path}`}
                  data-leaving={menuLeaving || undefined}
                  onKeyDown={onMenuKeyDown}
                  onMouseLeave={() => setActive(-1)}
                >
                  <div className="ui-pp__list">
                    <span
                      className="ui-pp__glide"
                      style={{ '--row': Math.max(active, 0) } as React.CSSProperties}
                      data-off={active < 0 || undefined}
                      aria-hidden="true"
                    />
                    {CHOICES.map((choice, index) => (
                      <button
                        key={choice.id}
                        ref={(node) => {
                          items.current[index] = node;
                        }}
                        type="button"
                        role="menuitem"
                        className="ui-pp__item"
                        data-tone={choice.tone}
                        data-active={active === index || undefined}
                        tabIndex={Math.max(active, 0) === index ? 0 : -1}
                        onMouseEnter={() => setActive(index)}
                        onFocus={() => setActive(index)}
                        onClick={() => decide(choice.id)}
                      >
                        {choice.label}
                        <Kbd>{choice.key}</Kbd>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </span>
            {decision ? (
              receipt
            ) : (
              <span className="ui-pp__hint" style={{ marginLeft: 'auto' }}>
                <span className="ui-pp__path">{path}</span>
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default PermissionPrompt;
