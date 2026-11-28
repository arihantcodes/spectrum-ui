'use client';

import * as React from 'react';
import {
  Badge,
  Button,
  CheckGlyph,
  Icon,
  Kbd,
  KitStyles,
  PixelMark,
  cn,
  findAgent,
  formatDuration,
  useElapsed,
} from './agent-kit';

/**
 * The moment an agent stops and asks. One card, one question, three answers —
 * Approve, Always allow, Deny — on 32px controls because this is the decision
 * the whole run waits on. The preview shows exactly what will happen: the
 * command and its directory, the email and its recipient, the charge and the
 * card. Once answered the card settles into a one-line receipt rather than
 * vanishing, so the reader can still see what they agreed to.
 */

const CSS = `
.ui-ar { width: 100%; max-width: 520px; }
.ui-ar__card { padding: 14px 16px 16px; }
.ui-ar__head { display: flex; align-items: center; gap: 8px; min-height: 20px; }
.ui-ar__who { color: var(--ui-ink); font-weight: 500; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-ar__who span { font-weight: 400; color: var(--ui-text); }
.ui-ar__head .ui-agent__badge { margin-inline-start: auto; }
.ui-ar__preview { margin-top: 12px; border-radius: calc(var(--ui-radius-lg) - 2px); background: var(--ui-subtle); padding: 10px 12px; }
.ui-ar__cmd { font-family: var(--ui-mono); font-size: 12.5px; line-height: 20px; letter-spacing: 0; color: var(--ui-ink); overflow-wrap: anywhere; }
.ui-ar__cmd b { font-weight: 500; color: var(--ui-muted); }
.ui-ar__cwd { display: flex; align-items: center; gap: 6px; margin-top: 4px; font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); }
.ui-ar__cwd svg { color: var(--ui-muted); }
.ui-ar__row { display: grid; grid-template-columns: 56px 1fr; column-gap: 12px; font-size: 12.5px; line-height: 20px; letter-spacing: 0; }
.ui-ar__row dt { color: var(--ui-muted); }
.ui-ar__row dd { margin: 0; color: var(--ui-ink); min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-ar__body { margin-top: 8px; padding-top: 8px; box-shadow: 0 -1px 0 var(--ui-line); color: var(--ui-text); max-height: 60px; overflow: hidden; mask: linear-gradient(#000 50%, transparent 97%); -webkit-mask: linear-gradient(#000 50%, transparent 97%); }
.ui-ar__amount { font-size: 20px; line-height: 26px; font-weight: 600; letter-spacing: -0.015em; color: var(--ui-ink); font-variant-numeric: tabular-nums; }
.ui-ar__amount small { font-size: 12.5px; line-height: 16px; font-weight: 400; color: var(--ui-muted); margin-inline-start: 6px; letter-spacing: 0; }
.ui-ar__note { display: flex; align-items: flex-start; gap: 6px; margin-top: 10px; font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); }
.ui-ar__note svg { flex: none; margin-top: 1px; }
.ui-ar__actions { display: flex; align-items: center; gap: 8px; margin-top: 14px; }
.ui-ar__actions .ui-agent__kbd { margin-inline-start: 4px; }
.ui-ar__actions .ui-agent__btn[data-tone="primary"] .ui-agent__kbd { background: color-mix(in srgb, var(--ui-on-primary) 16%, transparent); box-shadow: none; color: inherit; opacity: .8; }
.ui-ar__actions .ui-agent__btn[data-tone="danger"] .ui-agent__kbd { color: inherit; opacity: .7; }
.ui-ar__spacer { flex: 1; }
.ui-ar__receipt { display: flex; align-items: center; gap: 8px; min-height: 32px; animation: ui-rise 320ms var(--ui-ease) both; }
.ui-ar__receipt-icon { display: grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; flex: none; }
.ui-ar__receipt-icon[data-status="approved"] { background: var(--ui-success-soft); color: var(--ui-success); }
.ui-ar__receipt-icon[data-status="denied"] { background: var(--ui-danger-soft); color: var(--ui-danger); }
.ui-ar__receipt-icon svg { animation: ui-pop 460ms var(--ui-spring) both; }
.ui-ar__receipt-text { color: var(--ui-ink); font-weight: 500; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-ar__receipt-text span { font-weight: 400; color: var(--ui-muted); font-variant-numeric: tabular-nums; }
.ui-ar__receipt .ui-agent__btn { margin-inline-start: auto; }
.ui-ar__ask { animation: ui-fade 240ms ease both; }
@container (max-width: 440px) {
  .ui-ar__actions { flex-wrap: wrap; }
  .ui-ar__actions .ui-agent__kbd { display: none; }
  .ui-ar__spacer { display: none; }
  .ui-ar__actions .ui-agent__btn[data-tone="primary"] { order: -1; width: 100%; }
}
`;

export type ApprovalRequestVariant = 'Command' | 'Email' | 'Payment';
export type ApprovalDecision = 'approved' | 'denied' | 'always';

export interface ApprovalRequestProps {
  agentId?: string;
  variant?: ApprovalRequestVariant;
  /** Command variant */
  command?: string;
  cwd?: string;
  /** Email variant */
  to?: string;
  subject?: string;
  body?: string;
  /** Payment variant */
  amount?: number;
  currency?: string;
  payee?: string;
  card?: string;
  onDecide?: (decision: ApprovalDecision) => void;
  className?: string;
}

const COPY: Record<ApprovalRequestVariant, { verb: string; note: string }> = {
  Command: {
    verb: 'wants to run a command',
    note: 'Runs in the project shell with your permissions. Nothing leaves the machine.',
  },
  Email: {
    verb: 'wants to send an email',
    note: 'Sent from your address. The thread will show it as written by you.',
  },
  Payment: {
    verb: 'wants to make a payment',
    note: 'Charged now, refundable for 14 days from the vendor settings page.',
  },
};

export function ApprovalRequest({
  agentId = 'marlow',
  variant = 'Command',
  command = 'rm -rf .next && npm run build -- --profile',
  cwd = '~/work/lattice',
  to = 'ops@meridianlines.com',
  subject = 'SLA breach notice — RTM→FXT, week 28',
  body = 'Hi Dana — over the week of 13–20 July, four sailings on the Rotterdam–Felixstowe lane ran 2.3 days over the contracted transit window. Per section 4.2 of the agreement we are opening a formal notice…',
  amount = 148,
  currency = 'USD',
  payee = 'Vercel · Pro seat, 2 months',
  card = '•••• 4242',
  onDecide,
  className,
}: ApprovalRequestProps) {
  const agent = findAgent(agentId);
  const [decision, setDecision] = React.useState<ApprovalDecision | null>(null);
  const [leaving, setLeaving] = React.useState(false);
  const waited = useElapsed(decision === null && !leaving);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  function decide(next: ApprovalDecision) {
    if (leaving || decision) return;
    setLeaving(true);
    onDecide?.(next);
    timer.current = setTimeout(() => {
      setDecision(next);
      setLeaving(false);
    }, 280);
  }

  function reset() {
    setDecision(null);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (decision) return;
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      decide('approved');
    } else if (event.key === 'Escape') {
      event.preventDefault();
      decide('denied');
    }
  }

  const copy = COPY[variant];

  return (
    <div
      className={cn('ui-agent ui-ar', className)}
      data-variant={variant}
      data-status={decision ?? 'pending'}
      onKeyDown={onKeyDown}
    >
      <KitStyles />
      <style href="ui-approval-request" precedence="ui-agent-block">
        {CSS}
      </style>
      <div className="ui-agent__card ui-ar__card">
        {decision ? (
          <div className="ui-ar__receipt" role="status">
            <span
              className="ui-ar__receipt-icon"
              data-status={decision === 'denied' ? 'denied' : 'approved'}
              aria-hidden="true"
            >
              {decision === 'denied' ? <Icon.X size={12} strokeWidth={2} /> : <CheckGlyph />}
            </span>
            <span className="ui-ar__receipt-text">
              {decision === 'denied'
                ? 'Denied'
                : decision === 'always'
                  ? `Approved · ${variant === 'Command' ? 'commands like this' : variant === 'Email' ? 'emails to this address' : 'payments to this payee'} no longer ask`
                  : 'Approved'}{' '}
              <span>· answered after {formatDuration(waited)}</span>
            </span>
            <Button tone="quiet" size="sm" onClick={reset}>
              <Icon.Refresh size={14} /> Ask again
            </Button>
          </div>
        ) : (
          <div className="ui-ar__ask" data-leaving={leaving || undefined}>
            <div className="ui-ar__head">
              <PixelMark id={agent.id} color={agent.color} />
              <span className="ui-ar__who">
                {agent.name} <span>{copy.verb}</span>
              </span>
              <Badge status="needs-you" dot>
                Needs you
              </Badge>
            </div>

            <div className="ui-ar__preview">
              {variant === 'Command' && (
                <>
                  <div className="ui-ar__cmd">
                    <b>$</b> {command}
                  </div>
                  <div className="ui-ar__cwd">
                    <Icon.Folder size={14} />
                    {cwd}
                  </div>
                </>
              )}
              {variant === 'Email' && (
                <>
                  <dl className="ui-ar__row">
                    <dt>To</dt>
                    <dd>{to}</dd>
                    <dt>Subject</dt>
                    <dd>{subject}</dd>
                  </dl>
                  <div className="ui-ar__body">{body}</div>
                </>
              )}
              {variant === 'Payment' && (
                <>
                  <div className="ui-ar__amount">
                    {new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount)}
                    <small>{currency}</small>
                  </div>
                  <dl className="ui-ar__row" style={{ marginTop: 6 }}>
                    <dt>To</dt>
                    <dd>{payee}</dd>
                    <dt>Card</dt>
                    <dd className="ui-agent__mono">{card}</dd>
                  </dl>
                </>
              )}
            </div>

            <div className="ui-ar__note">
              <Icon.Info size={14} />
              {copy.note}
            </div>

            <div className="ui-ar__actions">
              <Button tone="danger" size="lg" onClick={() => decide('denied')}>
                Deny
                <Kbd>Esc</Kbd>
              </Button>
              <span className="ui-ar__spacer" />
              <Button tone="secondary" size="lg" onClick={() => decide('always')}>
                Always allow
              </Button>
              <Button tone="primary" size="lg" onClick={() => decide('approved')}>
                Approve
                <Kbd>⌘↵</Kbd>
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ApprovalRequest;
