'use client';

import { ThinkingSteps } from '@/components/spectrumui/blocks/agents/thinking-steps';
import { ShimmerStatus } from '@/components/spectrumui/blocks/agents/shimmer-status';
import { ReplySkeleton } from '@/components/spectrumui/blocks/agents/reply-skeleton';
import { AgentThread } from '@/components/spectrumui/blocks/agents/agent-thread';
import { AgentComposer } from '@/components/spectrumui/blocks/agents/agent-composer';
import { AgentRun } from '@/components/spectrumui/blocks/agents/agent-run';
import { RunControls } from '@/components/spectrumui/blocks/agents/run-controls';
import { RunSummary } from '@/components/spectrumui/blocks/agents/run-summary';
import { ToolCall } from '@/components/spectrumui/blocks/agents/tool-call';
import { TerminalOutput } from '@/components/spectrumui/blocks/agents/terminal-output';
import { ContextMeter } from '@/components/spectrumui/blocks/agents/context-meter';
import { ApprovalRequest } from '@/components/spectrumui/blocks/agents/approval-request';
import { PermissionPrompt } from '@/components/spectrumui/blocks/agents/permission-prompt';
import { PlanReview } from '@/components/spectrumui/blocks/agents/plan-review';
import { SuggestedEdit } from '@/components/spectrumui/blocks/agents/suggested-edit';
import { FileChanges } from '@/components/spectrumui/blocks/agents/file-changes';
import { AgentRoster } from '@/components/spectrumui/blocks/agents/agent-roster';
import { RunTree } from '@/components/spectrumui/blocks/agents/run-tree';
import { AgentHandoff } from '@/components/spectrumui/blocks/agents/agent-handoff';
import { LiveCursors } from '@/components/spectrumui/blocks/agents/live-cursors';
import { ActivityFeed } from '@/components/spectrumui/blocks/agents/activity-feed';
import { CanvasPin } from '@/components/spectrumui/blocks/agents/canvas-pin';

/**
 * The agent demos, keyed by block slug.
 *
 * Every one is keyed by its variant too: switching a pill remounts the block,
 * so entrances replay and any state the reader built up — a run they stopped,
 * an approval they answered — resets with it.
 */
export const AGENT_DEMOS: Record<string, (variant: string) => React.ReactNode> = {
  'thinking-steps': (variant) => (
    <ThinkingSteps key={variant} variant={variant as 'Live' | 'Done' | 'Compact'} />
  ),
  'shimmer-status': (variant) => (
    <ShimmerStatus key={variant} variant={variant as 'Label' | 'Detail' | 'Inline'} />
  ),
  'reply-skeleton': (variant) => (
    <ReplySkeleton key={variant} variant={variant as 'Message' | 'Sources' | 'Table'} />
  ),
  'agent-thread': (variant) => (
    <AgentThread key={variant} variant={variant as 'Thread' | 'Streaming'} />
  ),
  'agent-composer': (variant) => (
    <AgentComposer key={variant} variant={variant as 'Default' | 'Compact'} />
  ),
  'agent-run': (variant) => (
    <AgentRun key={variant} variant={variant as 'Running' | 'Needs you' | 'Done' | 'Failed'} />
  ),
  'run-controls': (variant) => (
    <RunControls key={variant} variant={variant as 'Bar' | 'Floating'} />
  ),
  'run-summary': (variant) => <RunSummary key={variant} variant={variant as 'Card' | 'Row'} />,
  'tool-call': (variant) => (
    <ToolCall key={variant} variant={variant as 'Collapsed' | 'Expanded' | 'Errored'} />
  ),
  'terminal-output': (variant) => (
    <TerminalOutput key={variant} variant={variant as 'Streaming' | 'Exited'} />
  ),
  'context-meter': (variant) => (
    <ContextMeter key={variant} variant={variant as 'Meter' | 'Breakdown'} />
  ),
  'approval-request': (variant) => (
    <ApprovalRequest key={variant} variant={variant as 'Command' | 'Email' | 'Payment'} />
  ),
  'permission-prompt': (variant) => (
    <PermissionPrompt key={variant} variant={variant as 'Inline' | 'Popover'} />
  ),
  'plan-review': (variant) => (
    <PlanReview key={variant} variant={variant as 'Review' | 'Approved'} />
  ),
  'suggested-edit': (variant) => (
    <SuggestedEdit key={variant} variant={variant as 'Prose' | 'Code'} />
  ),
  'file-changes': (variant) => (
    <FileChanges key={variant} variant={variant as 'List' | 'Grouped'} />
  ),
  'agent-roster': (variant) => <AgentRoster key={variant} variant={variant as 'List' | 'Grid'} />,
  'run-tree': (variant) => <RunTree key={variant} variant={variant as 'Fan-out' | 'Pipeline'} />,
  'agent-handoff': (variant) => (
    <AgentHandoff key={variant} variant={variant as 'Timeline' | 'Compact'} />
  ),
  'live-cursors': (variant) => (
    <LiveCursors key={variant} variant={variant as 'Gliding' | 'Typing' | 'Idle'} />
  ),
  'activity-feed': (variant) => (
    <ActivityFeed key={variant} variant={variant as 'Live' | 'Paused'} />
  ),
  'canvas-pin': (variant) => <CanvasPin key={variant} variant={variant as 'Pins' | 'Expanded'} />,
};
