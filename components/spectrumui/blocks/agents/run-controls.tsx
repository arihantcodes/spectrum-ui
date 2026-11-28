'use client';

import * as React from 'react';
import {
  Button,
  Icon,
  Kbd,
  KitStyles,
  cn,
  formatDuration,
  useElapsed,
  useInterval,
} from './agent-kit';

/**
 * Transport for a run: pause and resume on one toggle whose icon swaps, Stop
 * in danger, the step counter and a timer that ticks while running and holds
 * while paused. Space toggles pause and Escape stops whenever focus is inside
 * the bar. Stop and the final step both swap the bar's content in place for a
 * one-line receipt and a Restart button — the bar itself never moves.
 *
 * `Floating` is the same machine as a pill on the popover shadow, icon-only,
 * meant to hover over a thread.
 */

const CSS = `
.ui-rc { width: 100%; max-width: 520px; }
.ui-rc__bar {
  display: flex; align-items: center; gap: 10px; height: 44px; padding: 0 8px 0 14px;
  background: var(--ui-surface); border-radius: var(--ui-radius-lg); box-shadow: var(--ui-shadow-card);
}
.ui-rc[data-variant="Floating"] { max-width: 400px; }
.ui-rc[data-variant="Floating"] .ui-rc__bar {
  height: 40px; padding: 0 6px 0 14px; width: max-content; max-width: 100%; margin: 0 auto;
  border-radius: 999px; background: var(--ui-overlay); box-shadow: var(--ui-shadow-popover);
}
.ui-rc__live, .ui-rc__ended { display: flex; align-items: center; gap: 10px; flex: 1; min-width: 0; height: 100%; animation: ui-fade 220ms ease both; }
.ui-rc__count { font-weight: 500; color: var(--ui-ink); font-variant-numeric: tabular-nums; white-space: nowrap; flex: none; }
.ui-rc__count span { font-weight: 400; color: var(--ui-muted); }
.ui-rc__time { font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); font-variant-numeric: tabular-nums; white-space: nowrap; flex: none; min-width: 34px; }
.ui-rc__sep { width: 1px; height: 16px; background: var(--ui-line); flex: none; }
.ui-rc__actions .ui-agent__btn svg { animation: ui-swap-in 300ms cubic-bezier(.2,0,0,1) both; }
.ui-rc__actions { display: flex; align-items: center; gap: 4px; margin-inline-start: auto; }
.ui-rc__actions .ui-agent__kbd { margin-inline-start: 2px; }
.ui-rc__actions .ui-agent__btn[data-tone="danger"] .ui-agent__kbd { color: inherit; opacity: .7; }
.ui-rc__ended-text { color: var(--ui-ink); font-weight: 500; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-rc__ended-text span { font-weight: 400; color: var(--ui-muted); font-variant-numeric: tabular-nums; }
.ui-rc__ended .ui-agent__btn { margin-inline-start: auto; }
.ui-rc[data-variant="Floating"] .ui-rc__actions .ui-agent__kbd,
.ui-rc[data-variant="Floating"] .ui-rc__label { display: none; }
@container (max-width: 380px) {
  .ui-rc__actions .ui-agent__kbd { display: none; }
  .ui-rc__time { display: none; }
  .ui-rc__sep { display: none; }
}
`;

export type RunControlsVariant = 'Bar' | 'Floating';
export type RunControlsStatus = 'running' | 'paused' | 'stopped' | 'done';

export interface RunControlsProps {
  /** Step the run is on when it mounts. */
  step?: number;
  totalSteps?: number;
  /** Elapsed when it mounts, so a demo does not start at zero. */
  elapsedMs?: number;
  /** Milliseconds per step while running. */
  stepMs?: number;
  variant?: RunControlsVariant;
  onPause?: () => void;
  onResume?: () => void;
  onStop?: () => void;
  onRestart?: () => void;
  className?: string;
}

export function RunControls({
  step: initialStep = 3,
  totalSteps = 7,
  elapsedMs = 38_000,
  stepMs = 4000,
  variant = 'Bar',
  onPause,
  onResume,
  onStop,
  onRestart,
  className,
}: RunControlsProps) {
  const [status, setStatus] = React.useState<RunControlsStatus>('running');
  const [step, setStep] = React.useState(initialStep);
  // Elapsed banked at the last pause; the timer resumes from here.
  const [base, setBase] = React.useState(elapsedMs);
  const [leaving, setLeaving] = React.useState(false);
  const [ended, setEnded] = React.useState(false);
  const running = status === 'running';
  const live = status === 'running' || status === 'paused';
  const elapsed = useElapsed(running, base);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  useInterval(
    () => {
      if (step >= totalSteps) end('done');
      else setStep(step + 1);
    },
    running ? stepMs : null,
  );

  function toggle() {
    if (!live || leaving) return;
    if (running) {
      setBase(elapsed);
      setStatus('paused');
      onPause?.();
    } else {
      setStatus('running');
      onResume?.();
    }
  }

  function end(next: 'stopped' | 'done') {
    if (!live || leaving) return;
    setStatus(next);
    setLeaving(true);
    if (next === 'stopped') onStop?.();
    timer.current = setTimeout(() => {
      setLeaving(false);
      setEnded(true);
    }, 280);
  }

  function restart() {
    setStep(1);
    setBase(0);
    setEnded(false);
    setStatus('running');
    onRestart?.();
  }

  const pauseRef = React.useRef<HTMLButtonElement>(null);

  function onKeyDown(event: React.KeyboardEvent) {
    if (!live) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      end('stopped');
      return;
    }
    if (event.key !== ' ') return;
    // Another button with focus keeps its own Space; the pause button and the
    // bar itself toggle here, so a native click cannot fire a second time.
    const target = event.target as HTMLElement;
    if (target.tagName === 'BUTTON' && target !== pauseRef.current) return;
    event.preventDefault();
    toggle();
  }

  function onKeyUp(event: React.KeyboardEvent) {
    if (!live || event.key !== ' ') return;
    const target = event.target as HTMLElement;
    if (target.tagName === 'BUTTON' && target !== pauseRef.current) return;
    event.preventDefault();
  }

  const floating = variant === 'Floating';
  const paused = status === 'paused';

  return (
    <div className={cn('ui-agent ui-rc', className)} data-variant={variant} data-status={status}>
      <KitStyles />
      <style href="ui-run-controls" precedence="ui-agent-block">
        {CSS}
      </style>
      <div
        className="ui-rc__bar"
        role="group"
        aria-label="Run controls"
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
      >
        {ended ? (
          <div className="ui-rc__ended" role="status">
            <span className="ui-rc__ended-text">
              {status === 'done' ? 'Finished' : 'Stopped'}{' '}
              <span>
                after {formatDuration(elapsed)} · {step} {step === 1 ? 'step' : 'steps'}
              </span>
            </span>
            <Button tone="secondary" onClick={restart}>
              <Icon.Refresh size={14} /> Restart
            </Button>
          </div>
        ) : (
          <div className="ui-rc__live" data-leaving={leaving || undefined}>
            <span className="ui-rc__count">
              Step {step} <span>of {totalSteps}</span>
            </span>
            <span className="ui-rc__sep" aria-hidden="true" />
            <span className="ui-rc__time" aria-live="off">
              {formatDuration(elapsed)}
            </span>
            <span className="ui-rc__actions">
              <Button
                ref={pauseRef}
                tone="quiet"
                icon={floating}
                on={paused}
                aria-pressed={paused}
                aria-label={floating ? (paused ? 'Resume' : 'Pause') : undefined}
                className={floating ? 'ui-agent__tip' : undefined}
                data-tip={floating ? (paused ? 'Resume · Space' : 'Pause · Space') : undefined}
                onClick={toggle}
              >
                {paused ? <Icon.Play /> : <Icon.Pause />}
                <span className="ui-rc__label">{paused ? 'Resume' : 'Pause'}</span>
                <Kbd>Space</Kbd>
              </Button>
              <Button
                tone="danger"
                icon={floating}
                aria-label={floating ? 'Stop' : undefined}
                className={floating ? 'ui-agent__tip' : undefined}
                data-tip={floating ? 'Stop · Esc' : undefined}
                onClick={() => end('stopped')}
              >
                <Icon.Stop />
                <span className="ui-rc__label">Stop</span>
                <Kbd>Esc</Kbd>
              </Button>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default RunControls;
