'use client';

import * as React from 'react';
import {
  AGENTS,
  Button,
  Chip,
  Icon,
  KitStyles,
  PixelMark,
  cn,
  findAgent,
  formatDuration,
  useElapsed,
  useLeaving,
} from './agent-kit';

/**
 * Where you tell an agent what to do. A textarea that grows with the message
 * and never shows a ring — the card's own edge firms up instead — with the
 * people you have mentioned sitting above it as tinted chips, and the controls
 * that shape the run below: attach, model, run in background, send.
 *
 * Typing `@` opens a picker of the crew; Enter sends and Shift+Enter breaks the
 * line, the way every chat composer has worked since IRC. `Compact` folds the
 * whole thing into one 32px row for a sidebar or a command bar.
 */

const CSS = `
.ui-ac {
  --ui-ac-ring-focus: 0 0 0 1px var(--ui-line-strong), 0 1px 2px rgba(0,0,0,.04);
  width: 100%; max-width: 560px; position: relative;
}
.ui-ac__card {
  position: relative; background: var(--ui-surface); border-radius: var(--ui-radius-lg);
  box-shadow: var(--ui-shadow-card); padding: 14px 10px 10px;
  transition: box-shadow 140ms ease;
}
.ui-ac__card:focus-within { box-shadow: var(--ui-ac-ring-focus); }

/* Mentions */
.ui-ac__mentions { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 4px 8px; }
.ui-ac__chip { padding-inline-end: 4px; animation: ui-rise 320ms var(--ui-ease) both; }
.ui-ac__chip-x {
  display: grid; place-items: center; width: 16px; height: 16px; border-radius: var(--ui-radius-sm);
  color: var(--ui-muted); transition: background-color 140ms ease, color 140ms ease;
}
.ui-ac__chip-x svg { width: 12px; height: 12px; }

/* Field */
.ui-ac__input {
  display: block; width: 100%; min-height: 20px; max-height: 160px; padding: 0 4px;
  border: 0; outline: none; background: transparent; resize: none; color: var(--ui-ink);
  font-size: 13px; line-height: 20px; overflow-y: auto;
}
.ui-ac__input::placeholder { color: var(--ui-placeholder); }

/* Toolbar */
.ui-ac__bar { display: flex; align-items: center; gap: 4px; margin-top: 10px; }
.ui-ac__bar .ui-agent__btn[data-tone="primary"] { margin-inline-start: 4px; }
.ui-ac__spacer { flex: 1; }
.ui-ac__anchor { position: relative; flex: none; }
.ui-ac__model { height: 28px; padding: 0 8px; cursor: pointer; border-radius: var(--ui-radius); }
.ui-ac__model .ui-agent__chevron { width: 12px; height: 12px; }

/* Switch */
.ui-ac__toggle {
  display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 6px;
  border-radius: var(--ui-radius); font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted);
  transition: background-color 140ms ease, color 140ms ease;
}
.ui-ac__toggle[aria-checked="true"] { color: var(--ui-ink); }
.ui-ac__switch {
  position: relative; width: 28px; height: 16px; border-radius: 999px; flex: none;
  background: var(--ui-subtle-strong); transition: background-color 160ms ease;
}
.ui-ac__switch::after {
  content: ""; position: absolute; top: 2px; left: 2px; width: 12px; height: 12px; border-radius: 50%;
  background: var(--ui-surface); box-shadow: var(--ui-shadow-card);
  transition: transform 220ms var(--ui-ease), background-color 160ms ease;
}
.ui-ac__toggle[aria-checked="true"] .ui-ac__switch { background: var(--ui-primary); }
.ui-ac__toggle[aria-checked="true"] .ui-ac__switch::after { transform: translateX(12px); background: var(--ui-on-primary); }

/* Menus: open upward, since a composer sits at the foot of a thread. */
.ui-ac__menu {
  position: absolute; bottom: calc(100% + 6px); left: 0; width: 224px; z-index: 6;
  --ui-origin: bottom left;
}
.ui-ac__picker { left: 10px; }
.ui-ac__list { position: relative; display: flex; flex-direction: column; }
.ui-ac__glide {
  position: absolute; left: 0; right: 0; height: 28px; top: calc(var(--row) * 28px);
  border-radius: var(--ui-radius-sm); background: var(--ui-subtle-strong);
  transition: top 220ms var(--ui-ease), opacity 140ms ease; pointer-events: none;
}
.ui-ac__glide[data-off] { opacity: 0; }
.ui-ac__item {
  position: relative; z-index: 1; display: flex; align-items: center; gap: 8px; height: 28px; padding: 0 8px;
  width: 100%; border-radius: var(--ui-radius-sm); color: var(--ui-ink); font-weight: 500; text-align: start;
  white-space: nowrap;
}
.ui-ac__item:focus-visible { outline-offset: -2px; }
.ui-ac__item-hint { margin-inline-start: auto; font-size: 12px; line-height: 16px; letter-spacing: 0; font-weight: 400; color: var(--ui-muted); }
.ui-ac__item-check { width: 14px; height: 14px; color: var(--ui-ink); flex: none; }

/* Status line under the card: a fixed slot so nothing jumps. */
.ui-ac__status { height: 24px; padding: 4px 10px 0; }
.ui-ac__sent {
  font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); font-variant-numeric: tabular-nums;
  animation: ui-rise 320ms var(--ui-ease) both;
}

/* Compact: one 32px row. */
.ui-ac[data-variant="Compact"] .ui-ac__card { display: flex; align-items: center; gap: 4px; height: 32px; padding: 0 2px 0 10px; }
.ui-ac__cinput {
  flex: 1; min-width: 0; height: 32px; padding: 0; border: 0; outline: none; background: transparent;
  color: var(--ui-ink); font-size: 13px; line-height: 20px;
}
.ui-ac__cinput::placeholder { color: var(--ui-placeholder); }
.ui-ac[data-variant="Compact"] .ui-ac__model { height: 24px; }
.ui-ac[data-variant="Compact"] .ui-ac__menu { bottom: calc(100% + 8px); }

@media (pointer: coarse) {
  .ui-ac__item { height: 36px; }
  .ui-ac__glide { height: 36px; top: calc(var(--row) * 36px); }
  .ui-ac__toggle { height: 36px; }
  .ui-ac__input, .ui-ac__cinput { font-size: 16px; }
}
@container (max-width: 440px) {
  .ui-ac__toggle-text { display: none; }
  .ui-ac__model-name { max-width: 72px; overflow: hidden; text-overflow: ellipsis; }
}
@media (hover: hover) {
  .ui-ac__chip-x:hover { background: color-mix(in srgb, var(--agent) 22%, transparent); color: var(--ui-ink); }
  .ui-ac__model:hover, .ui-ac__model[aria-expanded="true"] { background: var(--ui-subtle-strong); color: var(--ui-ink); }
  .ui-ac__toggle:hover { background: var(--ui-subtle); color: var(--ui-ink); }
}
`;

export type AgentComposerVariant = 'Default' | 'Compact';

export interface ComposerModel {
  id: string;
  name: string;
  hint: string;
}

export interface AgentComposerProps {
  variant?: AgentComposerVariant;
  placeholder?: string;
  /** Ids from `AGENTS` already mentioned when the composer mounts. */
  initialMentions?: string[];
  models?: ComposerModel[];
  defaultModelId?: string;
  defaultBackground?: boolean;
  onSend?: (message: {
    text: string;
    mentions: string[];
    modelId: string;
    background: boolean;
  }) => void;
  className?: string;
}

const DEFAULT_MODELS: ComposerModel[] = [
  { id: 'pro', name: 'Lattice Pro', hint: 'Code' },
  { id: 'fast', name: 'Lattice Fast', hint: 'Quick edits' },
  { id: 'reason', name: 'Lattice Reason', hint: 'Long tasks' },
];

type Mention = { id: string };

export function AgentComposer({
  variant = 'Default',
  placeholder = 'Ask Juniper to fix the failing lane-report test…',
  initialMentions = ['juniper'],
  models = DEFAULT_MODELS,
  defaultModelId = 'pro',
  defaultBackground = false,
  onSend,
  className,
}: AgentComposerProps) {
  const compact = variant === 'Compact';
  const [text, setText] = React.useState('');
  const [modelId, setModelId] = React.useState(defaultModelId);
  const [background, setBackground] = React.useState(defaultBackground);
  const mentions = useLeaving<Mention>(initialMentions.map((id) => ({ id })));

  // Model menu
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [menuLeaving, setMenuLeaving] = React.useState(false);
  const [menuActive, setMenuActive] = React.useState(0);

  // @ picker
  const [mention, setMention] = React.useState<{ at: number; query: string } | null>(null);
  const [pickerActive, setPickerActive] = React.useState(0);

  // Sent receipt
  const [sent, setSent] = React.useState<{ key: number; to: string; leaving?: boolean } | null>(
    null,
  );

  const root = React.useRef<HTMLDivElement>(null);
  const field = React.useRef<HTMLTextAreaElement & HTMLInputElement>(null);
  const modelButton = React.useRef<HTMLButtonElement>(null);
  const menuItems = React.useRef<Array<HTMLButtonElement | null>>([]);
  const timers = React.useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const sends = React.useRef(0);
  React.useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);
  function later(fn: () => void, ms = 280) {
    timers.current.push(setTimeout(fn, ms));
  }

  const menuId = React.useId();
  const pickerId = React.useId();
  const model = models.find((m) => m.id === modelId) ?? models[0];
  const live = mentions.items.filter((m) => !m.leaving).map((m) => m.id);
  const candidates = mention
    ? AGENTS.filter(
        (agent) =>
          !live.includes(agent.id) &&
          agent.name.toLowerCase().startsWith(mention.query.toLowerCase()),
      )
    : [];
  const pickerOpen = mention !== null && candidates.length > 0;
  const canSend = text.trim().length > 0;

  // The textarea grows with its content, up to eight lines.
  React.useLayoutEffect(() => {
    const el = field.current;
    if (!el || compact) return;
    el.style.height = '0px';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [text, compact]);

  // Click anywhere outside the block closes whatever is open.
  React.useEffect(() => {
    if (!menuOpen && !pickerOpen) return;
    function onDown(event: PointerEvent) {
      if (root.current?.contains(event.target as Node)) return;
      setMention(null);
      setMenuLeaving(true);
      timers.current.push(
        setTimeout(() => {
          setMenuOpen(false);
          setMenuLeaving(false);
        }, 280),
      );
    }
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [menuOpen, pickerOpen]);

  /* ── Model menu ── */
  function openMenu() {
    if (menuOpen || menuLeaving) return;
    setMenuActive(
      Math.max(
        models.findIndex((m) => m.id === modelId),
        0,
      ),
    );
    setMenuOpen(true);
    requestAnimationFrame(() => {
      const index = Math.max(
        models.findIndex((m) => m.id === modelId),
        0,
      );
      menuItems.current[index]?.focus();
    });
  }
  function closeMenu(refocus = true) {
    if (!menuOpen || menuLeaving) return;
    setMenuLeaving(true);
    later(() => {
      setMenuOpen(false);
      setMenuLeaving(false);
    });
    if (refocus) modelButton.current?.focus();
  }
  function pickModel(id: string) {
    setModelId(id);
    closeMenu();
  }
  function onMenuKeyDown(event: React.KeyboardEvent) {
    const last = models.length - 1;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const next =
        event.key === 'ArrowDown'
          ? menuActive >= last
            ? 0
            : menuActive + 1
          : menuActive <= 0
            ? last
            : menuActive - 1;
      setMenuActive(next);
      menuItems.current[next]?.focus();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      pickModel(models[menuActive].id);
    } else if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault();
      closeMenu();
    } else if (event.key === 'Home') {
      event.preventDefault();
      setMenuActive(0);
      menuItems.current[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      setMenuActive(last);
      menuItems.current[last]?.focus();
    }
  }

  /* ── Text, mentions, send ── */
  function onChange(event: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) {
    const value = event.target.value;
    const caret = event.target.selectionStart ?? value.length;
    setText(value);
    const match = value.slice(0, caret).match(/(^|\s)@(\w*)$/);
    if (match) {
      const query = match[2];
      setMention({ at: caret - query.length - 1, query });
      setPickerActive(0);
    } else {
      setMention(null);
    }
  }

  function addMention(id: string) {
    if (!mention) return;
    const next = text.slice(0, mention.at) + text.slice(mention.at + 1 + mention.query.length);
    setText(next);
    setMention(null);
    mentions.add({ id });
    const el = field.current;
    if (el) {
      el.focus();
      requestAnimationFrame(() => el.setSelectionRange(mention.at, mention.at));
    }
  }

  function send() {
    if (!canSend) return;
    const to = findAgent(live[0] ?? 'juniper').name;
    onSend?.({ text: text.trim(), mentions: live, modelId, background });
    setText('');
    setMention(null);
    const key = ++sends.current;
    setSent({ key, to });
    later(() => setSent((s) => (s?.key === key ? { ...s, leaving: true } : s)), 2000 - 280);
    later(() => setSent((s) => (s?.key === key ? null : s)), 2000);
  }

  function onFieldKeyDown(event: React.KeyboardEvent) {
    if (pickerOpen) {
      const last = candidates.length - 1;
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setPickerActive((i) => (i >= last ? 0 : i + 1));
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setPickerActive((i) => (i <= 0 ? last : i - 1));
        return;
      }
      if (event.key === 'Enter' || event.key === 'Tab') {
        event.preventDefault();
        addMention(candidates[Math.min(pickerActive, last)].id);
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        setMention(null);
        return;
      }
    }
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      send();
    }
  }

  const activeOption = pickerOpen
    ? `${pickerId}-${candidates[Math.min(pickerActive, candidates.length - 1)].id}`
    : undefined;

  const picker = pickerOpen && (
    <div
      id={pickerId}
      className="ui-agent__popover ui-ac__menu ui-ac__picker"
      role="listbox"
      aria-label="Mention an agent"
    >
      <div className="ui-ac__list">
        <span
          className="ui-ac__glide"
          style={{ '--row': Math.min(pickerActive, candidates.length - 1) } as React.CSSProperties}
          aria-hidden="true"
        />
        {candidates.map((agent, index) => (
          <button
            key={agent.id}
            id={`${pickerId}-${agent.id}`}
            type="button"
            role="option"
            aria-selected={index === pickerActive}
            className="ui-ac__item"
            tabIndex={-1}
            onMouseEnter={() => setPickerActive(index)}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => addMention(agent.id)}
          >
            <PixelMark id={agent.id} color={agent.color} />
            {agent.name}
            <span className="ui-ac__item-hint">{agent.role}</span>
          </button>
        ))}
      </div>
    </div>
  );

  const modelMenu = (
    <span className="ui-ac__anchor">
      <button
        ref={modelButton}
        type="button"
        className="ui-agent__chip ui-ac__model"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-controls={menuOpen ? menuId : undefined}
        onClick={() => (menuOpen ? closeMenu() : openMenu())}
        onKeyDown={(event) => {
          if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && !menuOpen) {
            event.preventDefault();
            openMenu();
          }
        }}
      >
        <span className="ui-ac__model-name">{model.name}</span>
        <Icon.ChevronDown className="ui-agent__chevron" data-open={menuOpen || undefined} />
      </button>
      {menuOpen && (
        <div
          id={menuId}
          className="ui-agent__popover ui-ac__menu"
          role="menu"
          aria-label="Model"
          data-leaving={menuLeaving || undefined}
          onKeyDown={onMenuKeyDown}
          onMouseLeave={() => setMenuActive(-1)}
        >
          <div className="ui-ac__list">
            <span
              className="ui-ac__glide"
              style={{ '--row': Math.max(menuActive, 0) } as React.CSSProperties}
              data-off={menuActive < 0 || undefined}
              aria-hidden="true"
            />
            {models.map((item, index) => (
              <button
                key={item.id}
                ref={(node) => {
                  menuItems.current[index] = node;
                }}
                type="button"
                role="menuitemradio"
                aria-checked={item.id === modelId}
                className="ui-ac__item"
                data-active={menuActive === index || undefined}
                tabIndex={Math.max(menuActive, 0) === index ? 0 : -1}
                onMouseEnter={() => setMenuActive(index)}
                onFocus={() => setMenuActive(index)}
                onClick={() => pickModel(item.id)}
              >
                {item.name}
                <span className="ui-ac__item-hint">{item.hint}</span>
                {item.id === modelId && <Icon.Check className="ui-ac__item-check" size={14} />}
              </button>
            ))}
          </div>
        </div>
      )}
    </span>
  );

  const sendButton = (
    <Button tone="primary" icon disabled={!canSend} aria-label="Send" onClick={send}>
      <Icon.ArrowUp />
    </Button>
  );

  return (
    <div ref={root} className={cn('ui-agent ui-ac', className)} data-variant={variant}>
      <KitStyles />
      <style href="ui-agent-composer" precedence="ui-agent-block">
        {CSS}
      </style>

      <div className="ui-ac__card" data-open={menuOpen || pickerOpen || undefined}>
        {compact ? (
          <>
            <input
              ref={field}
              className="ui-ac__cinput"
              value={text}
              placeholder={placeholder}
              onChange={onChange}
              onKeyDown={onFieldKeyDown}
              aria-label="Message"
              role={pickerOpen ? 'combobox' : undefined}
              aria-expanded={pickerOpen || undefined}
              aria-controls={pickerOpen ? pickerId : undefined}
              aria-activedescendant={activeOption}
              autoComplete="off"
            />
            {modelMenu}
            {sendButton}
          </>
        ) : (
          <>
            {mentions.items.length > 0 && (
              <div className="ui-ac__mentions">
                {mentions.items.map((item) => {
                  const agent = findAgent(item.id);
                  return (
                    <Chip
                      key={item.id}
                      agent={agent.color}
                      className="ui-ac__chip"
                      data-leaving={item.leaving || undefined}
                    >
                      <PixelMark id={agent.id} color={agent.color} />
                      {agent.name}
                      <button
                        type="button"
                        className="ui-ac__chip-x"
                        aria-label={`Remove ${agent.name}`}
                        onClick={() => mentions.remove(item.id)}
                      >
                        <Icon.X />
                      </button>
                    </Chip>
                  );
                })}
              </div>
            )}
            <textarea
              ref={field}
              className="ui-ac__input"
              rows={1}
              value={text}
              placeholder={placeholder}
              onChange={onChange}
              onKeyDown={onFieldKeyDown}
              aria-label="Message"
              role={pickerOpen ? 'combobox' : undefined}
              aria-expanded={pickerOpen || undefined}
              aria-controls={pickerOpen ? pickerId : undefined}
              aria-activedescendant={activeOption}
            />
            <div className="ui-ac__bar">
              <Button tone="quiet" icon aria-label="Attach a file">
                <Icon.Paperclip />
              </Button>
              {modelMenu}
              <span className="ui-ac__spacer" />
              <button
                type="button"
                role="switch"
                aria-checked={background}
                className="ui-ac__toggle"
                onClick={() => setBackground((b) => !b)}
              >
                <span className="ui-ac__toggle-text">Run in background</span>
                <span className="ui-ac__switch" aria-hidden="true" />
              </button>
              {sendButton}
            </div>
          </>
        )}
        {picker}
      </div>

      <div className="ui-ac__status" role="status" aria-live="polite">
        {sent && <SentLine key={sent.key} to={sent.to} leaving={sent.leaving} />}
      </div>
    </div>
  );
}

/** Its own component so the elapsed figure restarts for every send. */
function SentLine({ to, leaving }: { to: string; leaving?: boolean }) {
  const elapsed = useElapsed(true);
  return (
    <span className="ui-ac__sent" data-leaving={leaving || undefined}>
      Sent to {to} · {formatDuration(elapsed)} ago
    </span>
  );
}

export default AgentComposer;
