'use client';

import * as React from 'react';
import { Badge, Button, Collapse, Icon, KitStyles, cn } from './agent-kit';

/**
 * What an agent changed, as a file list you can open. Each row is the path in
 * mono, a neutral status badge and the +/− counts in muted tabular figures;
 * a click opens a four-line mini diff through grid rows, so the list grows
 * without jumping. `Grouped` folds the same files under their directories,
 * each header a 28px row with a count and a chevron that turns. Review flips
 * to Reviewed with a pop and stays, so the reader can see the list was read.
 */

const CSS = `
.ui-fc { width: 100%; max-width: 520px; }
.ui-fc__card { padding: 8px 4px 4px; }
.ui-fc__head { display: flex; align-items: center; gap: 8px; height: 28px; padding: 0 8px 0 12px; margin-bottom: 4px; }
.ui-fc__title { font-weight: 500; color: var(--ui-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; font-variant-numeric: tabular-nums; }
.ui-fc__title span { font-weight: 400; color: var(--ui-muted); }
.ui-fc__head .ui-agent__btn { margin-inline-start: auto; }
.ui-fc__head .ui-agent__btn[data-on] svg { animation: ui-pop 460ms var(--ui-spring) both; color: var(--ui-success); }
.ui-fc__list { display: flex; flex-direction: column; }
.ui-fc__row {
  display: flex; align-items: center; gap: 8px; width: 100%; height: 36px; padding: 0 8px;
  border-radius: var(--ui-radius); color: var(--ui-ink); text-align: start;
  transition: background-color 140ms ease;
}
.ui-fc__row[aria-expanded="true"] { background: var(--ui-subtle); }
.ui-fc__row svg:first-child { color: var(--ui-muted); }
.ui-fc__path { flex: 1; min-width: 0; font-family: var(--ui-mono); font-size: 12.5px; letter-spacing: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-fc__path b { font-weight: 400; color: var(--ui-muted); }
.ui-fc__count { font-size: 12px; line-height: 16px; letter-spacing: 0; color: var(--ui-muted); font-variant-numeric: tabular-nums; white-space: nowrap; flex: none; }
.ui-fc__diff { margin: 2px 8px 6px; padding: 4px 0; border-radius: var(--ui-radius-sm); background: var(--ui-subtle); font-family: var(--ui-mono); font-size: 12px; line-height: 20px; letter-spacing: 0; color: var(--ui-text); overflow: hidden; }
.ui-fc__line { display: grid; grid-template-columns: 24px 1fr; height: 20px; white-space: pre; padding: 0 8px 0 0; }
.ui-fc__line[data-kind="add"] { background: var(--ui-success-soft); }
.ui-fc__line[data-kind="del"] { background: var(--ui-danger-soft); color: var(--ui-muted); }
.ui-fc__sign { text-align: center; color: var(--ui-muted); user-select: none; }
.ui-fc__src { overflow: hidden; text-overflow: ellipsis; }
.ui-fc__group { display: flex; align-items: center; gap: 6px; width: 100%; height: 28px; padding: 0 8px; border-radius: var(--ui-radius); color: var(--ui-ink); text-align: start; transition: background-color 140ms ease; }
.ui-fc__group .ui-agent__chevron { width: 14px; height: 14px; }
.ui-fc__group svg { color: var(--ui-muted); }
.ui-fc__dir { font-family: var(--ui-mono); font-size: 12.5px; letter-spacing: 0; font-weight: 500; }
.ui-fc__group .ui-fc__count { margin-inline-start: 2px; }
.ui-fc__group + .ui-agent__collapse .ui-fc__row { padding-inline-start: 28px; }
.ui-fc__section + .ui-fc__section { margin-top: 2px; }

@media (pointer: coarse) {
  .ui-fc__row { height: 40px; }
  .ui-fc__group { height: 36px; }
}
@container (max-width: 440px) {
  .ui-fc__row .ui-agent__badge { display: none; }
  .ui-fc__title span { display: none; }
}
@media (hover: hover) {
  .ui-fc__row:hover { background: var(--ui-subtle); }
  .ui-fc__group:hover { background: var(--ui-subtle); }
}
`;

export type FileChangesVariant = 'List' | 'Grouped';
export type FileStatus = 'modified' | 'added' | 'deleted';

export interface DiffLine {
  kind: 'ctx' | 'add' | 'del';
  text: string;
}

export interface ChangedFile {
  path: string;
  status: FileStatus;
  added: number;
  removed: number;
  /** A short excerpt, usually four lines. */
  diff?: DiffLine[];
}

export interface FileChangesProps {
  files?: ChangedFile[];
  variant?: FileChangesVariant;
  /** Whether the Review button starts in its Reviewed state. */
  defaultReviewed?: boolean;
  onReview?: (reviewed: boolean) => void;
  className?: string;
}

const DEFAULT_FILES: ChangedFile[] = [
  {
    path: 'reports/weekly-lanes.ts',
    status: 'modified',
    added: 12,
    removed: 5,
    diff: [
      { kind: 'ctx', text: 'const grace = graceWindow(config);' },
      { kind: 'del', text: 'if (lane.late > 24) breach.push(lane);' },
      { kind: 'add', text: 'if (lane.late > grace) breach.push(lane);' },
      { kind: 'ctx', text: 'return breachSection(breach, now);' },
    ],
  },
  {
    path: 'reports/sla-window.ts',
    status: 'added',
    added: 18,
    removed: 0,
    diff: [
      { kind: 'add', text: "import { GRACE_HOURS } from '../config/sla';" },
      { kind: 'add', text: 'const HOUR = 60 * 60 * 1000;' },
      { kind: 'add', text: 'export function graceWindow(config: SlaConfig) {' },
      { kind: 'add', text: '  return (config.graceHours ?? GRACE_HOURS) * HOUR;' },
    ],
  },
  {
    path: 'reports/legacy-lanes.ts',
    status: 'deleted',
    added: 0,
    removed: 6,
    diff: [
      { kind: 'del', text: '// Kept for the 24h report; remove once SLA lands.' },
      { kind: 'del', text: 'export function legacyBreaches(lanes: Lane[]) {' },
      { kind: 'del', text: '  return lanes.filter((lane) => lane.late > 24);' },
      { kind: 'del', text: '}' },
    ],
  },
  {
    path: 'tests/lane-report.test.ts',
    status: 'modified',
    added: 9,
    removed: 1,
    diff: [
      { kind: 'ctx', text: "it('flags lanes past the grace window', () => {" },
      { kind: 'del', text: '  const report = weeklyLanes(fixture, { cutoff: 24 });' },
      { kind: 'add', text: '  const report = weeklyLanes(fixture, { graceHours: 48 });' },
      { kind: 'add', text: "  expect(report.breaches.map((b) => b.lane)).toEqual(['RTM-FXT']);" },
    ],
  },
  {
    path: 'tests/fixtures/lanes.json',
    status: 'modified',
    added: 2,
    removed: 0,
    diff: [
      { kind: 'ctx', text: '  { "id": "RTM-FXT", "late": 55 },' },
      { kind: 'add', text: '  { "id": "RTM-HAM", "late": 30 },' },
      { kind: 'add', text: '  { "id": "ANR-FXT", "late": 2 },' },
      { kind: 'ctx', text: '  { "id": "LEH-SOU", "late": 0 }' },
    ],
  },
];

const STATUS_LABEL: Record<FileStatus, string> = {
  modified: 'Modified',
  added: 'Added',
  deleted: 'Deleted',
};

const SIGN: Record<DiffLine['kind'], string> = { ctx: ' ', add: '+', del: '−' };

function splitPath(path: string) {
  const index = path.lastIndexOf('/');
  return index < 0 ? ['', path] : [path.slice(0, index + 1), path.slice(index + 1)];
}

export function FileChanges({
  files = DEFAULT_FILES,
  variant = 'List',
  defaultReviewed = false,
  onReview,
  className,
}: FileChangesProps) {
  const [open, setOpen] = React.useState<string[]>([]);
  const [closedDirs, setClosedDirs] = React.useState<string[]>([]);
  const [reviewed, setReviewed] = React.useState(defaultReviewed);
  const idBase = React.useId();

  const added = files.reduce((sum, file) => sum + file.added, 0);
  const removed = files.reduce((sum, file) => sum + file.removed, 0);

  function toggleFile(path: string) {
    setOpen((list) => (list.includes(path) ? list.filter((p) => p !== path) : [...list, path]));
  }
  function toggleDir(dir: string) {
    setClosedDirs((list) => (list.includes(dir) ? list.filter((d) => d !== dir) : [...list, dir]));
  }
  function review() {
    const next = !reviewed;
    setReviewed(next);
    onReview?.(next);
  }

  // Group by the first path segment; files without a slash share a root group.
  const groups: Array<{ dir: string; files: ChangedFile[] }> = [];
  for (const file of files) {
    const slash = file.path.indexOf('/');
    const dir = slash < 0 ? './' : file.path.slice(0, slash + 1);
    const group = groups.find((g) => g.dir === dir);
    if (group) group.files.push(file);
    else groups.push({ dir, files: [file] });
  }

  function renderFile(file: ChangedFile, index: number, stripDir?: string) {
    const isOpen = open.includes(file.path);
    const panelId = `${idBase}-${index}`;
    const shown =
      stripDir && file.path.startsWith(stripDir) ? file.path.slice(stripDir.length) : file.path;
    const [dir, name] = splitPath(shown);
    return (
      <li key={file.path} data-status={file.status} data-open={isOpen || undefined}>
        <button
          type="button"
          className="ui-fc__row"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={() => toggleFile(file.path)}
        >
          <Icon.File />
          <span className="ui-fc__path">
            <b>{dir}</b>
            {name}
          </span>
          <Badge>{STATUS_LABEL[file.status]}</Badge>
          <span className="ui-fc__count">
            +{file.added} −{file.removed}
          </span>
          <Icon.ChevronDown
            className="ui-agent__chevron"
            data-open={isOpen || undefined}
            size={14}
          />
        </button>
        <Collapse open={isOpen} id={panelId}>
          <div className="ui-fc__diff">
            {(file.diff ?? []).map((line, i) => (
              <div key={i} className="ui-fc__line" data-kind={line.kind}>
                <span className="ui-fc__sign" aria-hidden="true">
                  {SIGN[line.kind]}
                </span>
                <span className="ui-fc__src">{line.text}</span>
              </div>
            ))}
          </div>
        </Collapse>
      </li>
    );
  }

  return (
    <div
      className={cn('ui-agent ui-fc', className)}
      data-variant={variant}
      data-reviewed={reviewed || undefined}
    >
      <KitStyles />
      <style href="ui-file-changes" precedence="ui-agent-block">
        {CSS}
      </style>
      <div className="ui-agent__card ui-fc__card">
        <div className="ui-fc__head">
          <span className="ui-fc__title">
            {files.length} files changed{' '}
            <span>
              · +{added} −{removed}
            </span>
          </span>
          <Button tone="secondary" size="sm" on={reviewed} onClick={review} aria-pressed={reviewed}>
            {reviewed ? (
              <>
                <Icon.Check size={14} /> Reviewed
              </>
            ) : (
              'Review'
            )}
          </Button>
        </div>

        {variant === 'Grouped' ? (
          groups.map((group, g) => {
            const dirOpen = !closedDirs.includes(group.dir);
            const panelId = `${idBase}-dir-${g}`;
            return (
              <div key={group.dir} className="ui-fc__section">
                <button
                  type="button"
                  className="ui-fc__group"
                  aria-expanded={dirOpen}
                  aria-controls={panelId}
                  onClick={() => toggleDir(group.dir)}
                >
                  <Icon.ChevronDown
                    className="ui-agent__chevron"
                    data-open={dirOpen || undefined}
                  />
                  <Icon.Folder size={14} />
                  <span className="ui-fc__dir">{group.dir}</span>
                  <span className="ui-fc__count">{group.files.length}</span>
                </button>
                <Collapse open={dirOpen} id={panelId}>
                  <ul className="ui-fc__list">
                    {group.files.map((file, i) => renderFile(file, g * 100 + i, group.dir))}
                  </ul>
                </Collapse>
              </div>
            );
          })
        ) : (
          <ul className="ui-fc__list">{files.map((file, i) => renderFile(file, i))}</ul>
        )}
      </div>
    </div>
  );
}

export default FileChanges;
