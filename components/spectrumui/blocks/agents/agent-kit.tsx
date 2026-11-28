/**
 * Everything the agent blocks share: the token sheet, the five motion patterns,
 * the parts that recur in every surface an agent works in (pixel mark, badge,
 * button, kbd, step list, collapse) and the hooks that keep state honest
 * (elapsed timers, animated exits).
 *
 * It ships as a second file inside every block's registry item, so
 * `npx shadcn add @spectrumui/thinking-steps` still writes one working block.
 *
 * The system is small on purpose: three radii, two shadows, three control
 * heights, one easing curve and five motion patterns. Every block declares its
 * own variables as fallbacks on top of these, so a host that already defines
 * `--ds-ink` or `--ds-radius` sees its own theme come through.
 *
 * Colour is grey almost everywhere. It appears only in status badges, agent
 * identity and the focus ring — text hierarchy is opacity of one ink, not hue.
 */

'use client';

import * as React from 'react';

/* ── Class names ──────────────────────────────────────────────────────────── */

/** Joins class names, dropping falsy values. Local so the kit has no imports. */
export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ');
}

/* ── Tokens and shared parts ──────────────────────────────────────────────── */

export const KIT_CSS = `
.ui-agent {
  --ui-ink: var(--ds-ink, rgba(0,0,0,.88));
  --ui-text: var(--ds-text, rgba(0,0,0,.72));
  --ui-muted: var(--ds-muted, rgba(0,0,0,.45));
  --ui-placeholder: var(--ds-placeholder, rgba(0,0,0,.30));
  --ui-surface: var(--ds-surface, #ffffff);
  --ui-subtle: var(--ds-subtle, rgba(0,0,0,.03));
  --ui-subtle-strong: rgba(0,0,0,.06);
  --ui-overlay: var(--ds-overlay, #ffffff);
  --ui-line: var(--ds-border, rgba(0,0,0,.08));
  --ui-line-strong: var(--ds-border-strong, rgba(0,0,0,.13));
  --ui-primary: var(--ds-primary, rgba(0,0,0,.88));
  --ui-on-primary: var(--ds-on-primary, #ffffff);
  --ui-focus: var(--ds-focus, rgba(0,96,226,.70));
  --ui-danger: #c4320a;
  --ui-danger-soft: rgba(240,68,56,.12);
  --ui-warning: #b25e00;
  --ui-warning-soft: rgba(242,138,46,.13);
  --ui-success: #1e8a4f;
  --ui-success-soft: rgba(95,200,138,.16);
  --ui-info: #0070d6;
  --ui-info-soft: rgba(1,144,254,.12);
  --ui-shadow-card: var(--ds-shadow-card, 0 0 0 1px rgba(0,0,0,.06), 0 1px 2px rgba(0,0,0,.04));
  --ui-shadow-popover: var(--ds-shadow-popover, 0 0 0 1px rgba(0,0,0,.06), 0 1px 2px rgba(0,0,0,.04), 0 8px 24px -6px rgba(0,0,0,.10));
  --ui-shadow-cursor: drop-shadow(0 2px 4px rgba(0,0,0,.22));
  --ui-radius-sm: var(--ds-radius-sm, 5px);
  --ui-radius: var(--ds-radius, 7px);
  --ui-radius-lg: var(--ds-radius-lg, 10px);
  --ui-radius-tray: 16px;
  --ui-ease: cubic-bezier(.32,.72,.24,1);
  --ui-ease-ui: cubic-bezier(.22,1,.36,1);
  --ui-spring: cubic-bezier(.34,1.56,.64,1);
  --ui-font: var(--font-inter), "Inter", ui-sans-serif, system-ui, -apple-system, sans-serif;
  --ui-mono: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-family: var(--ui-font);
  font-size: 13px;
  line-height: 20px;
  letter-spacing: -0.006em;
  font-feature-settings: "cv05", "ss01";
  color: var(--ui-text);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-align: start;
  container-type: inline-size;
  box-sizing: border-box;
}
.ui-agent *, .ui-agent ::before, .ui-agent ::after { box-sizing: border-box; }
:where(.ui-agent button, .ui-agent input, .ui-agent textarea, .ui-agent select) {
  font: inherit; letter-spacing: inherit; color: inherit; margin: 0;
}
:where(.ui-agent button) { background: none; border: 0; padding: 0; cursor: pointer; }
.ui-agent svg { display: block; flex: none; }
:where(.ui-agent) :is(p, ul, ol, h1, h2, h3) { margin: 0; }
:where(.ui-agent) :is(ul, ol) { padding: 0; list-style: none; }
:where(.ui-agent button) { -webkit-tap-highlight-color: transparent; }

:is(.dark, [data-theme="dark"]) .ui-agent {
  --ui-ink: var(--ds-ink, rgba(255,255,255,.90));
  --ui-text: var(--ds-text, rgba(255,255,255,.62));
  --ui-muted: var(--ds-muted, rgba(255,255,255,.46));
  --ui-placeholder: var(--ds-placeholder, rgba(255,255,255,.30));
  --ui-surface: var(--ds-surface, #1c1c1e);
  --ui-subtle: var(--ds-subtle, rgba(255,255,255,.04));
  --ui-subtle-strong: rgba(255,255,255,.08);
  --ui-overlay: var(--ds-overlay, #1f1f22);
  --ui-line: var(--ds-border, rgba(255,255,255,.14));
  --ui-line-strong: var(--ds-border-strong, rgba(255,255,255,.20));
  --ui-primary: var(--ds-primary, rgba(255,255,255,.90));
  --ui-on-primary: var(--ds-on-primary, #161618);
  --ui-focus: var(--ds-focus, rgba(77,141,255,.80));
  --ui-danger: #ff8a7a;
  --ui-danger-soft: rgba(240,68,56,.14);
  --ui-warning: #ffb35c;
  --ui-warning-soft: rgba(242,138,46,.14);
  --ui-success: #7dcf9f;
  --ui-success-soft: rgba(95,200,138,.14);
  --ui-info: #4fb0fe;
  --ui-info-soft: rgba(1,144,254,.14);
  --ui-shadow-card: var(--ds-shadow-card, 0 0 0 .5px rgba(255,255,255,.10), 0 1px 2px rgba(0,0,0,.40));
  --ui-shadow-popover: var(--ds-shadow-popover, 0 0 0 .5px rgba(255,255,255,.12), 0 12px 32px -8px rgba(0,0,0,.60));
  --ui-shadow-cursor: drop-shadow(0 2px 4px rgba(0,0,0,.5));
}

/* Keyframes — the five patterns, plus their exits and the signature strokes. */
@keyframes ui-rise { 0% { opacity: 0; transform: translateY(6px); filter: blur(3px); } }
@keyframes ui-pop { 0% { transform: scale(.5); } 60% { transform: scale(1.12); } 100% { transform: scale(1); } }
@keyframes ui-sheen { 0% { background-position: 100% 0; } 100% { background-position: 0 0; } }
@keyframes ui-twinkle { 0%, 100% { opacity: 1; } 50% { opacity: .2; } }
@keyframes ui-leave { 100% { opacity: 0; transform: translateY(-6px) scale(.985); filter: blur(2px); } }
@keyframes ui-grow { 0% { transform: scaleY(0); } }
@keyframes ui-draw { 100% { stroke-dashoffset: 0; } }
@keyframes ui-pulse { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(.7); opacity: .45; } }
@keyframes ui-spin { 100% { transform: rotate(360deg); } }
@keyframes ui-blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
@keyframes ui-fade { 0% { opacity: 0; } }
@keyframes ui-popin { 0% { opacity: 0; transform: scale(.96); } }
@keyframes ui-swap-in { 0% { opacity: 0; transform: scale(.25); filter: blur(4px); } }

/* Type roles */
.ui-agent__title { font-size: 14px; line-height: 20px; font-weight: 550; letter-spacing: -0.011em; color: var(--ui-ink); text-wrap: balance; }
:where(.ui-agent) p { text-wrap: pretty; }
.ui-agent__label { font-weight: 500; color: var(--ui-ink); }
.ui-agent__meta { font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); }
.ui-agent__eyebrow { font-size: 10.5px; line-height: 16px; font-weight: 600; letter-spacing: .05em; text-transform: uppercase; color: var(--ui-muted); }
.ui-agent__mono { font-family: var(--ui-mono); letter-spacing: 0; font-variant-numeric: tabular-nums; }
.ui-agent__num { font-variant-numeric: tabular-nums; }
.ui-agent__truncate { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.ui-agent__wrap { overflow-wrap: anywhere; }

/* Surfaces */
.ui-agent__card { background: var(--ui-surface); border-radius: var(--ui-radius-lg); box-shadow: var(--ui-shadow-card); padding: 16px; }
.ui-agent__tray { background: var(--ui-subtle); border-radius: var(--ui-radius-tray); padding: 4px; }
.ui-agent__popover { background: var(--ui-overlay); border-radius: var(--ui-radius-lg); box-shadow: var(--ui-shadow-popover); padding: 4px; transform-origin: var(--ui-origin, top left); animation: ui-popin 160ms var(--ui-ease-ui) both; }
.ui-agent__fade { mask: linear-gradient(#000 50%, transparent 97%); -webkit-mask: linear-gradient(#000 50%, transparent 97%); }
.ui-agent__rule { height: 1px; background: var(--ui-line); }

/* Buttons: 24 / 28 / 32, one radius, near-black primary. */
.ui-agent__btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 28px; padding: 0 10px; border-radius: var(--ui-radius);
  font-size: 13px; line-height: 20px; font-weight: 500; letter-spacing: -0.006em;
  color: var(--ui-ink); white-space: nowrap; user-select: none; flex: none;
  transition: background-color 140ms ease, color 140ms ease, opacity 140ms ease, box-shadow 140ms ease, transform 150ms cubic-bezier(.23,1,.32,1);
}
.ui-agent__btn:not(:disabled):active { transform: scale(.96); }
.ui-agent__btn:disabled { opacity: .2; pointer-events: none; }
.ui-agent__btn[data-size="sm"] { height: 24px; padding: 0 8px; font-size: 12px; line-height: 16px; gap: 4px; }
.ui-agent__btn[data-size="lg"] { height: 32px; padding: 0 12px; }
.ui-agent__btn[data-icon] { width: 28px; padding: 0; }
.ui-agent__btn[data-icon][data-size="sm"] { width: 24px; }
.ui-agent__btn[data-icon][data-size="lg"] { width: 32px; }
.ui-agent__btn[data-tone="primary"] { background: var(--ui-primary); color: var(--ui-on-primary); }
.ui-agent__btn[data-tone="secondary"] { background: var(--ui-surface); box-shadow: 0 0 0 1px var(--ui-line); }
.ui-agent__btn[data-tone="quiet"] { color: var(--ui-muted); }
.ui-agent__btn[data-tone="quiet"][data-on] { background: var(--ui-subtle-strong); color: var(--ui-ink); }
.ui-agent__btn[data-tone="danger"] { color: var(--ui-danger); }
.ui-agent__btn svg { width: 16px; height: 16px; }
.ui-agent__btn[data-size="sm"] svg { width: 14px; height: 14px; }

/* Fields: no focus ring, the edge firms up instead. */
.ui-agent__field {
  width: 100%; height: 28px; padding: 0 10px; border: 0; border-radius: var(--ui-radius);
  background: var(--ui-surface); box-shadow: 0 0 0 1px var(--ui-line); color: var(--ui-ink);
  transition: box-shadow 140ms ease;
}
.ui-agent__field:focus, .ui-agent__field:focus-visible { outline: none; box-shadow: 0 0 0 1px var(--ui-line-strong); }
.ui-agent__field::placeholder { color: var(--ui-placeholder); }

/* Badge: the only place colour lives. */
.ui-agent__badge {
  display: inline-flex; align-items: center; gap: 4px; height: 20px; padding: 0 6px;
  border-radius: var(--ui-radius-sm); font-size: 11px; line-height: 20px; font-weight: 500; letter-spacing: 0;
  background: var(--ui-subtle); color: var(--ui-muted); white-space: nowrap; flex: none;
  font-variant-numeric: tabular-nums;
}
.ui-agent__badge svg { width: 12px; height: 12px; }
.ui-agent__badge[data-status="running"], .ui-agent__badge[data-status="info"] { background: var(--ui-info-soft); color: var(--ui-info); }
.ui-agent__badge[data-status="done"], .ui-agent__badge[data-status="success"] { background: var(--ui-success-soft); color: var(--ui-success); }
.ui-agent__badge[data-status="failed"], .ui-agent__badge[data-status="danger"] { background: var(--ui-danger-soft); color: var(--ui-danger); }
.ui-agent__badge[data-status="needs-you"], .ui-agent__badge[data-status="warning"] { background: var(--ui-warning-soft); color: var(--ui-warning); }
.ui-agent__badge-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.ui-agent__badge[data-status="running"] .ui-agent__badge-dot { animation: ui-pulse 1.2s ease-in-out infinite; }

/* Chip, kbd */
.ui-agent__chip {
  display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 8px;
  border-radius: var(--ui-radius-sm); background: var(--ui-subtle); color: var(--ui-text);
  font-size: 12px; line-height: 16px; font-weight: 500; letter-spacing: 0; white-space: nowrap;
  transition: background-color 140ms ease, color 140ms ease;
}
.ui-agent__chip svg { width: 14px; height: 14px; color: var(--ui-muted); }
.ui-agent__chip[data-agent] { background: color-mix(in srgb, var(--agent) 12%, transparent); color: var(--ui-ink); }
.ui-agent__kbd {
  display: inline-flex; align-items: center; justify-content: center; min-width: 18px; height: 18px; padding: 0 4px;
  border-radius: var(--ui-radius-sm); background: var(--ui-subtle); box-shadow: inset 0 0 0 1px var(--ui-line);
  font-family: var(--ui-mono); font-size: 11px; line-height: 14px; font-weight: 500; color: var(--ui-muted);
}

/* Pixel mark: a mirrored 3×3 grid of 3px squares in a 16px box. */
.ui-agent__mark {
  display: grid; grid-template-columns: repeat(3, 3px); grid-auto-rows: 3px; gap: 1.5px;
  width: 16px; height: 16px; place-content: center; flex: none;
  --agent: var(--ui-ink);
}
.ui-agent__mark i { display: block; background: var(--agent); border-radius: .75px; opacity: 1; }
.ui-agent__mark i[data-off] { opacity: 0; }
.ui-agent__mark[data-working] i:not([data-off]) { animation: ui-twinkle 1.2s ease-in-out infinite; animation-delay: calc(var(--d) * 90ms); }
.ui-agent__mark[data-size="lg"] { grid-template-columns: repeat(3, 5px); grid-auto-rows: 5px; gap: 2.5px; width: 24px; height: 24px; }
.ui-agent__mark[data-size="lg"] i { border-radius: 1px; }

/* Avatar with the working ring. */
.ui-agent__avatar {
  position: relative; display: grid; place-items: center; width: 24px; height: 24px;
  border-radius: 50%; background: var(--ui-subtle-strong); color: var(--ui-ink); flex: none;
  font-size: 10.5px; line-height: 1; font-weight: 600; letter-spacing: 0;
  transition: opacity 160ms ease;
}
.ui-agent__avatar[data-idle] { opacity: .4; }
.ui-agent__avatar[data-working]::after {
  content: ""; position: absolute; inset: -4px; border-radius: 50%;
  background: conic-gradient(transparent 0 60deg, var(--agent, var(--ui-ink)) 360deg);
  -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 1.5px));
  mask: radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 1.5px));
  animation: ui-spin 850ms linear infinite;
}
.ui-agent__avatar[data-size="sm"] { width: 20px; height: 20px; font-size: 9px; }
.ui-agent__avatar[data-size="lg"] { width: 32px; height: 32px; font-size: 12px; }

/* Shimmer text: a sweep clipped to the glyphs. */
.ui-agent__shimmer { position: relative; display: inline-block; color: var(--ui-muted); white-space: nowrap; }
.ui-agent__shimmer::after {
  content: attr(data-text); position: absolute; inset: 0; color: transparent;
  background: linear-gradient(100deg, transparent 35%, var(--ui-ink) 50%, transparent 65%) 0 0 / 300% 100%;
  -webkit-background-clip: text; background-clip: text;
  animation: ui-sheen 1.6s linear infinite;
}

/* Skeleton */
.ui-agent__sheen {
  --sh: var(--ui-subtle-strong); --shine: var(--ui-subtle);
  background: linear-gradient(100deg, var(--sh) 35%, var(--shine) 50%, var(--sh) 65%) 0 0 / 300% 100%;
  border-radius: var(--ui-radius-sm); animation: ui-sheen 1.6s linear infinite;
}

/* Spinner */
.ui-agent__spinner {
  width: 14px; height: 14px; border-radius: 50%; flex: none;
  border: 1.5px solid var(--ui-line-strong); border-top-color: var(--ui-ink);
  animation: ui-spin .9s linear infinite;
}

/* Entrances and exits */
.ui-agent__rise { animation: ui-rise 420ms var(--ui-ease) both; animation-delay: calc(var(--i, 0) * 40ms); }
.ui-agent [data-leaving] { animation: ui-leave 280ms var(--ui-ease) forwards !important; pointer-events: none; }

/* Collapse: grid rows, never height auto. */
.ui-agent__collapse { display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows 280ms var(--ui-ease), opacity 200ms ease; }
.ui-agent__collapse[data-open] { grid-template-rows: 1fr; opacity: 1; }
.ui-agent__collapse > * { overflow: hidden; min-height: 0; }
.ui-agent__chevron { transition: transform 200ms var(--ui-ease); transform: rotate(-90deg); color: var(--ui-muted); }
[data-open] > .ui-agent__chevron, .ui-agent__chevron[data-open] { transform: rotate(0deg); }

/* Step list: the signature thinking motion. */
.ui-agent__steps { display: flex; flex-direction: column; }
.ui-agent__step { display: grid; grid-template-columns: 16px 1fr; column-gap: 10px; animation: ui-rise 520ms var(--ui-ease) both; animation-delay: calc(var(--i, 0) * 60ms); }
.ui-agent__step-spine { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.ui-agent__step-node { display: grid; place-items: center; width: 16px; height: 20px; flex: none; }
.ui-agent__step-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--ui-line-strong); transition: background-color 160ms ease, border-radius 220ms var(--ui-ease); }
.ui-agent__step[data-status="active"] .ui-agent__step-dot { border-radius: 2px; background: var(--agent, var(--ui-info)); animation: ui-pulse 1.2s ease-in-out infinite; }
.ui-agent__step[data-status="failed"] .ui-agent__step-dot { background: var(--ui-danger); }
.ui-agent__step-check { width: 14px; height: 14px; color: var(--ui-success); animation: ui-pop 460ms var(--ui-spring) both; }
.ui-agent__step-check path { stroke-dasharray: 9; stroke-dashoffset: 9; animation: ui-draw 360ms var(--ui-ease) 180ms forwards; }
.ui-agent__step-rail { width: 1px; flex: 1; min-height: 8px; background: var(--ui-line); transform-origin: center top; animation: ui-grow 520ms var(--ui-ease) both; animation-delay: calc(var(--i, 0) * 60ms + 120ms); }
.ui-agent__step-body { padding-bottom: 10px; min-width: 0; }
.ui-agent__step:last-child .ui-agent__step-body { padding-bottom: 0; }
.ui-agent__step-label { color: var(--ui-ink); transition: color 160ms ease; }
.ui-agent__step[data-status="pending"] .ui-agent__step-label { color: var(--ui-muted); }
.ui-agent__step[data-status="failed"] .ui-agent__step-label { color: var(--ui-danger); }
.ui-agent__step-detail { font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); margin-top: 2px; overflow-wrap: anywhere; }
.ui-agent__step-row { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
.ui-agent__step-time { margin-inline-start: auto; font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); font-variant-numeric: tabular-nums; flex: none; }

/* Caret for streaming text. */
.ui-agent__caret { display: inline-block; width: 2px; height: 14px; margin-inline-start: 2px; vertical-align: -2px; background: var(--ui-ink); border-radius: 1px; animation: ui-blink 1.1s steps(1) infinite; }
[data-typing] .ui-agent__caret, .ui-agent__caret[data-typing] { animation: none; }

/* Tooltip: 250ms show delay so it never flickers. */
.ui-agent__tip { position: relative; }
.ui-agent__tip::after {
  content: attr(data-tip); position: absolute; left: 50%; bottom: calc(100% + 6px); transform: translate(-50%, 2px);
  padding: 0 8px; height: 24px; line-height: 24px; white-space: nowrap; border-radius: var(--ui-radius-sm);
  background: var(--ui-ink); color: var(--ui-on-primary); font-size: 12px; font-weight: 500; letter-spacing: 0;
  opacity: 0; pointer-events: none; transition: opacity 150ms ease, transform 150ms var(--ui-ease); z-index: 6;
}

/* Focus: one ring everywhere. */
.ui-agent :is(button, a, [tabindex], select):focus-visible { outline: 2px solid var(--ui-focus); outline-offset: 2px; }
.ui-agent [data-inset-focus]:focus-visible { outline-offset: -2px; }

@media (prefers-reduced-motion: reduce) {
  .ui-agent *, .ui-agent ::before, .ui-agent ::after { animation: none !important; transition: none !important; }
  /* Movement, scale and blur go; a short opacity cross-fade stays so nothing pops. */
  .ui-agent__rise, .ui-agent__step, .ui-agent__popover { animation: ui-fade 200ms ease both !important; }
  .ui-agent [data-leaving] { animation: ui-fade 150ms ease reverse forwards !important; }
  .ui-agent__collapse { transition: opacity 150ms ease !important; }
}
@media (forced-colors: active) {
  /* Shadow rings vanish in forced colours; draw a real edge there. */
  .ui-agent__card, .ui-agent__popover, .ui-agent__field, .ui-agent__btn[data-tone="primary"], .ui-agent__btn[data-tone="secondary"], .ui-agent__badge, .ui-agent__kbd { outline: 1px solid CanvasText; outline-offset: -1px; }
}
@media (pointer: coarse) {
  .ui-agent__btn { height: 36px; padding: 0 14px; }
  .ui-agent__btn[data-size="sm"] { height: 32px; padding: 0 10px; }
  .ui-agent__btn[data-icon] { width: 36px; padding: 0; }
  .ui-agent__field { height: 36px; font-size: 16px; }
}
@media (hover: hover) {
  .ui-agent__btn[data-tone="primary"]:hover { opacity: .86; }
  .ui-agent__btn[data-tone="secondary"]:hover { box-shadow: 0 0 0 1px var(--ui-line-strong); background: var(--ui-subtle); }
  .ui-agent__btn[data-tone="quiet"]:hover { background: var(--ui-subtle); color: var(--ui-ink); }
  .ui-agent__btn[data-tone="danger"]:hover { background: var(--ui-danger-soft); }
  .ui-agent__field:hover { box-shadow: 0 0 0 1px var(--ui-line-strong); }
  .ui-agent__chip[data-agent]:hover { background: color-mix(in srgb, var(--agent) 22%, transparent); }
  .ui-agent__tip:hover::after, .ui-agent__tip:focus-visible::after { opacity: 1; transform: translate(-50%, 0); transition-delay: 250ms; }
}
`;

/** Hoisted once per page by React 19, however many blocks render it. */
export function KitStyles() {
  return (
    <style href="ui-agent-kit" precedence="ui-agent">
      {KIT_CSS}
    </style>
  );
}

/* ── Agent identity ───────────────────────────────────────────────────────── */

/** The category palette — agent identity and charts only, never decoration. */
export const PALETTE = [
  '#0190fe',
  '#5fc88a',
  '#e8b000',
  '#f28a2e',
  '#f04438',
  '#ee3e9e',
  '#a651f0',
  '#13b3a0',
  '#14b3f0',
] as const;

export function hashId(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function agentColor(id: string) {
  return PALETTE[hashId(id) % PALETTE.length];
}

export interface Agent {
  id: string;
  name: string;
  role: string;
  color: string;
}

/** The fixture crew every block shares, so a reader meets the same names. */
export const AGENTS: Agent[] = [
  { id: 'atlas', name: 'Atlas', role: 'Research', color: '#0190fe' },
  { id: 'juniper', name: 'Juniper', role: 'Code', color: '#5fc88a' },
  { id: 'sable', name: 'Sable', role: 'Review', color: '#a651f0' },
  { id: 'marlow', name: 'Marlow', role: 'Ops', color: '#13b3a0' },
  { id: 'quill', name: 'Quill', role: 'Writing', color: '#e8b000' },
];

export function findAgent(id: string) {
  return AGENTS.find((agent) => agent.id === id) ?? AGENTS[0];
}

/**
 * Six bits of the id's hash fill the left column and the centre column; the
 * right column mirrors the left. Marks with fewer than three lit cells read as
 * a speck, so the centre cell is forced on when the pattern runs thin.
 */
export function markPattern(id: string) {
  const bits = hashId(id);
  const left = [bits & 1, (bits >> 1) & 1, (bits >> 2) & 1];
  const mid = [(bits >> 3) & 1, (bits >> 4) & 1, (bits >> 5) & 1];
  const lit = left.reduce((a, b) => a + b, 0) * 2 + mid.reduce((a, b) => a + b, 0);
  if (lit < 3) mid[1] = 1;
  if (lit < 2) left[1] = 1;
  const cells: Array<{ on: boolean; r: number; c: number }> = [];
  for (let r = 0; r < 3; r++) {
    cells.push({ on: left[r] === 1, r, c: 0 });
    cells.push({ on: mid[r] === 1, r, c: 1 });
    cells.push({ on: left[r] === 1, r, c: 2 });
  }
  return cells;
}

export interface PixelMarkProps {
  id: string;
  color?: string;
  /** Pulses the lit cells in a diagonal wave. */
  working?: boolean;
  size?: 'md' | 'lg';
  className?: string;
}

/** An agent's identity: never a sparkle, a robot or a wand. */
export function PixelMark({ id, color, working, size = 'md', className }: PixelMarkProps) {
  const cells = React.useMemo(() => markPattern(id), [id]);
  return (
    <span
      className={cn('ui-agent__mark', className)}
      style={{ '--agent': color ?? agentColor(id) } as React.CSSProperties}
      data-working={working || undefined}
      data-size={size === 'lg' ? 'lg' : undefined}
      aria-hidden="true"
    >
      {cells.map((cell, index) => (
        <i
          key={index}
          data-off={cell.on ? undefined : ''}
          style={{ '--d': cell.r + cell.c } as React.CSSProperties}
        />
      ))}
    </span>
  );
}

export interface AvatarProps {
  name: string;
  color?: string;
  working?: boolean;
  idle?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/** Initials in a circle, with the conic working ring when the agent is busy. */
export function Avatar({ name, color, working, idle, size = 'md', className }: AvatarProps) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
  return (
    <span
      className={cn('ui-agent__avatar', className)}
      style={color ? ({ '--agent': color } as React.CSSProperties) : undefined}
      data-working={working || undefined}
      data-idle={idle || undefined}
      data-size={size === 'md' ? undefined : size}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

/* ── Small parts ──────────────────────────────────────────────────────────── */

export type BadgeStatus =
  | 'neutral'
  | 'running'
  | 'done'
  | 'failed'
  | 'needs-you'
  | 'info'
  | 'success'
  | 'danger'
  | 'warning';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  status?: BadgeStatus;
  dot?: boolean;
}

export function Badge({ status = 'neutral', dot, className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn('ui-agent__badge', className)}
      data-status={status === 'neutral' ? undefined : status}
      {...props}
    >
      {dot && <span className="ui-agent__badge-dot" aria-hidden="true" />}
      {children}
    </span>
  );
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: 'primary' | 'secondary' | 'quiet' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  icon?: boolean;
  on?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { tone = 'secondary', size = 'md', icon, on, className, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn('ui-agent__btn', className)}
      data-tone={tone}
      data-size={size === 'md' ? undefined : size}
      data-icon={icon || undefined}
      data-on={on || undefined}
      {...props}
    />
  );
});

export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return <kbd className={cn('ui-agent__kbd', className)}>{children}</kbd>;
}

export interface ChipProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Tints the chip with an agent's colour. */
  agent?: string;
}

export function Chip({ agent, className, style, ...props }: ChipProps) {
  return (
    <span
      className={cn('ui-agent__chip', className)}
      data-agent={agent ? '' : undefined}
      style={agent ? ({ '--agent': agent, ...style } as React.CSSProperties) : style}
      {...props}
    />
  );
}

/** "Thinking…" with a sweep across the glyphs. */
export function ShimmerText({ text, className }: { text: string; className?: string }) {
  return (
    <span className={cn('ui-agent__shimmer', className)} data-text={text}>
      {text}
    </span>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <span className={cn('ui-agent__spinner', className)} aria-hidden="true" />;
}

export interface CollapseProps {
  open: boolean;
  children: React.ReactNode;
  className?: string;
  id?: string;
}

/** Height animates through grid rows, so content never jumps. */
export function Collapse({ open, children, className, id }: CollapseProps) {
  return (
    <div
      id={id}
      className={cn('ui-agent__collapse', className)}
      data-open={open || undefined}
      aria-hidden={!open}
    >
      <div>{children}</div>
    </div>
  );
}

/* ── Steps ────────────────────────────────────────────────────────────────── */

export type StepStatus = 'done' | 'active' | 'pending' | 'failed';

export interface Step {
  id: string;
  label: string;
  detail?: string;
  status: StepStatus;
  /** Milliseconds the step took, shown right-aligned in tabular figures. */
  durationMs?: number;
}

export function CheckGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('ui-agent__step-check', className)}
      aria-hidden="true"
    >
      <path d="M3 7.5 5.6 10 11 4.5" pathLength={9} />
    </svg>
  );
}

export interface StepsProps {
  steps: Step[];
  /** Hides details and tightens the rhythm. */
  compact?: boolean;
  /** Agent colour for the active dot. */
  color?: string;
  className?: string;
}

/**
 * The step list: each step rises in, the rail between them grows from the top,
 * the active dot becomes a pulsing rounded square, and a finished step's check
 * pops in and draws itself.
 */
export function Steps({ steps, compact, color, className }: StepsProps) {
  return (
    <ol
      className={cn('ui-agent__steps', className)}
      style={color ? ({ '--agent': color } as React.CSSProperties) : undefined}
    >
      {steps.map((step, index) => (
        <li
          key={step.id}
          className="ui-agent__step"
          data-status={step.status}
          style={{ '--i': index } as React.CSSProperties}
        >
          <span className="ui-agent__step-spine">
            <span className="ui-agent__step-node">
              {step.status === 'done' ? (
                <CheckGlyph />
              ) : (
                <span className="ui-agent__step-dot" aria-hidden="true" />
              )}
            </span>
            {index < steps.length - 1 && (
              <span className="ui-agent__step-rail" aria-hidden="true" />
            )}
          </span>
          <span className="ui-agent__step-body">
            <span className="ui-agent__step-row">
              <span className="ui-agent__step-label ui-agent__truncate">{step.label}</span>
              {step.durationMs !== undefined && (
                <span className="ui-agent__step-time">{formatDuration(step.durationMs)}</span>
              )}
            </span>
            {!compact && step.detail && (
              <span className="ui-agent__step-detail">{step.detail}</span>
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}

/* ── Icons: rounded line icons, 1.5px stroke, 16px by default ─────────────── */

type IconProps = React.SVGProps<SVGSVGElement> & { size?: number };

function make(paths: React.ReactNode, viewBox = '0 0 24 24') {
  const Component = ({ size = 16, ...props }: IconProps) => (
    <svg
      viewBox={viewBox}
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths}
    </svg>
  );
  return Component;
}

export const Icon = {
  Check: make(<path d="m5 12.5 4.5 4.5L19 7.5" />),
  X: make(<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />),
  ChevronDown: make(<path d="m6.5 9.5 5.5 5.5 5.5-5.5" />),
  ChevronRight: make(<path d="m9.5 6.5 5.5 5.5-5.5 5.5" />),
  ChevronUp: make(<path d="m6.5 14.5 5.5-5.5 5.5 5.5" />),
  ArrowRight: make(<path d="M5 12h14M13 6l6 6-6 6" />),
  ArrowUp: make(<path d="M12 19V5M6 11l6-6 6 6" />),
  ArrowLeft: make(<path d="M19 12H5M11 6l-6 6 6 6" />),
  Plus: make(<path d="M12 5v14M5 12h14" />),
  Minus: make(<path d="M5 12h14" />),
  Dots: make(
    <>
      <circle cx="6" cy="12" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="18" cy="12" r="1" />
    </>,
  ),
  Play: make(<path d="M7.5 5.5v13l10-6.5z" />),
  Pause: make(<path d="M8 6v12M16 6v12" />),
  Stop: make(<rect x="6.5" y="6.5" width="11" height="11" rx="2" />),
  Send: make(<path d="M4.5 11.5 19 5l-5.5 14.5-2.75-6.25z M19 5l-8.25 8.25" />),
  Terminal: make(<path d="m5.5 7.5 4.5 4.5-4.5 4.5M12.5 17h6" />),
  Code: make(<path d="m8.5 7.5-5 4.5 5 4.5M15.5 7.5l5 4.5-5 4.5" />),
  File: make(
    <path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8zM14 3.5V8h4.5" />,
  ),
  Folder: make(
    <path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />,
  ),
  Globe: make(
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.5 2.5 2.5 14.5 0 17M12 3.5c-2.5 2.5-2.5 14.5 0 17" />
    </>,
  ),
  Search: make(<path d="M15.5 15.5 20 20M10.5 17a6.5 6.5 0 1 1 0-13 6.5 6.5 0 0 1 0 13z" />),
  Alert: make(
    <>
      <path d="M12 4 3.5 19h17z" />
      <path d="M12 10v4M12 16.5v.5" />
    </>,
  ),
  Info: make(
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5M12 8v.5" />
    </>,
  ),
  Clock: make(
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>,
  ),
  Copy: make(
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <path d="M5.5 15.5h-1a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
    </>,
  ),
  Mail: make(
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="m4 7 8 5.5L20 7" />
    </>,
  ),
  Shield: make(<path d="M12 3.5 5 6v5.5c0 4 3 7.5 7 9 4-1.5 7-5 7-9V6zM9.5 12l1.75 1.75L15 10" />),
  Lock: make(
    <>
      <rect x="5.5" y="10.5" width="13" height="10" rx="2" />
      <path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" />
    </>,
  ),
  Cursor: make(<path d="M5.5 4.5 19 10.5l-6 2-2 6z" />),
  Bolt: make(<path d="M13 3.5 5.5 13.5h6l-1 7 8-10.5h-6z" />),
  Branch: make(
    <>
      <circle cx="7" cy="6" r="2" />
      <circle cx="7" cy="18" r="2" />
      <circle cx="17" cy="9" r="2" />
      <path d="M7 8v8M17 11c0 3-3 4-7 4" />
    </>,
  ),
  Refresh: make(
    <path d="M4.5 12a7.5 7.5 0 0 1 13-5.2L20 9M19.5 12a7.5 7.5 0 0 1-13 5.2L4 15M20 4.5V9h-4.5M4 19.5V15h4.5" />,
  ),
  Cpu: make(
    <>
      <rect x="6.5" y="6.5" width="11" height="11" rx="2" />
      <rect x="10" y="10" width="4" height="4" rx="1" />
      <path d="M9 3.5v3M15 3.5v3M9 17.5v3M15 17.5v3M3.5 9h3M3.5 15h3M17.5 9h3M17.5 15h3" />
    </>,
  ),
  Database: make(
    <>
      <ellipse cx="12" cy="6" rx="7.5" ry="2.5" />
      <path d="M4.5 6v12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5V6M4.5 12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5" />
    </>,
  ),
  Eye: make(
    <>
      <path d="M3 12c2-4 5.5-6.5 9-6.5s7 2.5 9 6.5c-2 4-5.5 6.5-9 6.5S5 16 3 12z" />
      <circle cx="12" cy="12" r="2.75" />
    </>,
  ),
  Edit: make(
    <path d="M4.5 19.5h4l10-10a1.5 1.5 0 0 0 0-2.1l-1.9-1.9a1.5 1.5 0 0 0-2.1 0l-10 10zM13.5 7.5l3 3" />,
  ),
  Trash: make(
    <path d="M5 7h14M9.5 7V5.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V7M7 7l.8 11.2a1.5 1.5 0 0 0 1.5 1.3h5.4a1.5 1.5 0 0 0 1.5-1.3L17 7M10 11v5M14 11v5" />,
  ),
  Link: make(
    <path d="M10 14a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-1 1M14 10a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l1-1" />,
  ),
  Diff: make(<path d="M7.5 4.5v8M3.5 8.5h8M3.5 17.5h8M15 11.5 19 15.5l-4 4" />),
  Git: make(
    <>
      <circle cx="12" cy="5" r="1.75" />
      <circle cx="12" cy="19" r="1.75" />
      <circle cx="12" cy="12" r="1.75" />
      <path d="M12 6.75v3.5M12 13.75v3.5" />
    </>,
  ),
  Users: make(
    <>
      <circle cx="9.5" cy="8" r="3" />
      <path d="M3.5 19c0-3 2.7-5 6-5s6 2 6 5M15.5 5.5a3 3 0 0 1 0 5.5M18 14.5c1.7.7 2.5 2.3 2.5 4.5" />
    </>,
  ),
  Calendar: make(
    <>
      <rect x="3.5" y="5.5" width="17" height="15" rx="2" />
      <path d="M3.5 10h17M8 3.5v4M16 3.5v4" />
    </>,
  ),
  Card: make(
    <>
      <rect x="3.5" y="6" width="17" height="12" rx="2" />
      <path d="M3.5 10h17M7 14.5h3" />
    </>,
  ),
  Pin: make(
    <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" />,
  ),
  Paperclip: make(
    <path d="m17.5 11-6 6a3.5 3.5 0 0 1-5-5l7-7a2.5 2.5 0 0 1 3.5 3.5l-7 7a1.5 1.5 0 0 1-2-2l6-6" />,
  ),
  Image: make(
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
      <circle cx="9" cy="9.5" r="1.5" />
      <path d="m3.5 16 4.5-4 4 3.5 3-2.5 5.5 4" />
    </>,
  ),
  Sliders: make(<path d="M5 7h7M16 7h3M5 12h2M11 12h8M5 17h9M18 17h1M14 5v4M9 10v4M16 15v4" />),
  Brain: make(
    <path d="M9.5 4.5a2.5 2.5 0 0 0-2.4 3.2A3 3 0 0 0 5.5 13a3 3 0 0 0 2 5.3 2.5 2.5 0 0 0 4.5-1.3v-10a2.5 2.5 0 0 0-2.5-2.5zM14.5 4.5a2.5 2.5 0 0 1 2.4 3.2A3 3 0 0 1 18.5 13a3 3 0 0 1-2 5.3 2.5 2.5 0 0 1-4.5-1.3v-10a2.5 2.5 0 0 1 2.5-2.5z" />,
  ),
  Layers: make(
    <path d="m12 4 8.5 4.5L12 13 3.5 8.5zM3.5 12.5 12 17l8.5-4.5M3.5 16.5 12 21l8.5-4.5" />,
  ),
  Circle: make(<circle cx="12" cy="12" r="8.5" />),
  Dot: make(<circle cx="12" cy="12" r="3" fill="currentColor" stroke="none" />),
  Expand: make(<path d="M9 4.5H4.5V9M15 4.5h4.5V9M9 19.5H4.5V15M15 19.5h4.5V15" />),
  Collapse: make(<path d="M4.5 9H9V4.5M19.5 9H15V4.5M4.5 15H9v4.5M19.5 15H15v4.5" />),
  Command: make(
    <path d="M9 6.5a2.5 2.5 0 1 0-2.5 2.5H9zm0 0v11m0-11h6m-6 11a2.5 2.5 0 1 1-2.5-2.5H9zm6-11a2.5 2.5 0 1 1 2.5 2.5H15zm0 0v11m0 0a2.5 2.5 0 1 0 2.5-2.5H15zM9 9h6v6H9z" />,
  ),
  Hand: make(
    <path d="M8.5 12V5.5a1.5 1.5 0 0 1 3 0V11m0-7a1.5 1.5 0 0 1 3 0v7m0-5.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-12 0v-2.5a1.5 1.5 0 0 1 3 0" />,
  ),
  Message: make(
    <path d="M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H10l-4.5 3.5V16.5a2 2 0 0 1-1-2z" />,
  ),
};

/* ── Hooks ────────────────────────────────────────────────────────────────── */

export function useReducedMotion() {
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return reduced;
}

/** Runs `fn` every `ms` while `ms` is a number; pass null to pause. */
export function useInterval(fn: () => void, ms: number | null) {
  const ref = React.useRef(fn);
  React.useEffect(() => {
    ref.current = fn;
  });
  React.useEffect(() => {
    if (ms === null) return;
    const id = setInterval(() => ref.current(), ms);
    return () => clearInterval(id);
  }, [ms]);
}

/**
 * Elapsed milliseconds, ticking every 100ms while `running`. Frozen at its last
 * value once it stops, so a finished run keeps its figure; starts over from
 * `from` the next time `running` turns on, so a replay reads from zero.
 */
export function useElapsed(running: boolean, from = 0, tick = 100) {
  const [elapsed, setElapsed] = React.useState(from);
  const [wasRunning, setWasRunning] = React.useState(running);
  // Reset during render on the off → on edge, the sanctioned way to derive
  // state from a prop change without an extra effect pass.
  if (running !== wasRunning) {
    setWasRunning(running);
    if (running) setElapsed(from);
  }
  React.useEffect(() => {
    if (!running) return;
    const start = Date.now() - from;
    const id = setInterval(() => setElapsed(Date.now() - start), tick);
    return () => clearInterval(id);
  }, [running, from, tick]);
  return elapsed;
}

export interface Leaving {
  leaving?: boolean;
}

/**
 * A list whose items animate out before they unmount: `remove` marks the item
 * `leaving`, CSS runs `ui-leave`, and 280ms later the item is gone.
 */
export function useLeaving<T extends { id: string }>(initial: T[]) {
  const [items, setItems] = React.useState<Array<T & Leaving>>(initial);
  const timers = React.useRef<Array<ReturnType<typeof setTimeout>>>([]);
  React.useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);
  const remove = React.useCallback((id: string) => {
    setItems((list) => list.map((item) => (item.id === id ? { ...item, leaving: true } : item)));
    timers.current.push(
      setTimeout(() => setItems((list) => list.filter((item) => item.id !== id)), 280),
    );
  }, []);
  const add = React.useCallback((item: T, position: 'start' | 'end' = 'end') => {
    setItems((list) => (position === 'start' ? [item, ...list] : [...list, item]));
  }, []);
  const update = React.useCallback((id: string, patch: Partial<T>) => {
    setItems((list) => list.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }, []);
  const reset = React.useCallback((next: T[]) => setItems(next), []);
  return { items, remove, add, update, reset, setItems };
}

/* ── Formatting ───────────────────────────────────────────────────────────── */

/** 820 → "0.8s", 64_300 → "1:04", 3_725_000 → "1:02:05". */
export function formatDuration(ms: number) {
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  return `${h > 0 ? `${h}:` : ''}${mm}:${String(s).padStart(2, '0')}`;
}

/** 12_400 → "12.4k", 1_250_000 → "1.25M". */
export function formatTokens(n: number) {
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 10_000 ? 2 : 1).replace(/\.?0+$/, '')}k`;
  return `${(n / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M`;
}

/** 0.0421 → "$0.042", 1.5 → "$1.50". */
export function formatCost(usd: number) {
  if (usd < 0.01) return `$${usd.toFixed(4).replace(/0+$/, '')}`;
  if (usd < 1) return `$${usd.toFixed(3)}`;
  return `$${usd.toFixed(2)}`;
}

/** 15:04 style clock for timestamps. */
export function formatClock(ms: number) {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
