import { ActionPreviewEvent } from '@activepieces/shared';
import { t } from 'i18next';
import { useId, useLayoutEffect, useRef, useState } from 'react';

import { TextWithTooltip } from '@/components/custom/text-with-tooltip';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent } from '@/components/ui/collapsible';
import { piecesHooks } from '@/features/pieces/hooks/pieces-hooks';

import { normalizePieceName } from '../lib/message-parsers';

import { CardEnter } from './chat-ui/card-enter';
import { cardMeta } from './chat-ui/card-meta';
import {
  StatusCard,
  StatusCardHeader,
  StatusCardTile,
} from './chat-ui/status-card';
import { KeyValueWell } from './chat-ui/value-well';

export function ActionPreviewCard(props: ActionPreviewCardProps) {
  return (
    <CardEnter animate>
      <ActionPreviewBody {...props} />
    </CardEnter>
  );
}

function ActionPreviewBody({
  preview,
  onRun,
  onCancel,
}: ActionPreviewCardProps) {
  const [submitted, setSubmitted] = useState(false);
  const submittedRef = useRef(false);
  const [showAll, setShowAll] = useState(false);
  const tableId = useId();
  const { summary } = piecesHooks.usePieceSummary({
    name: normalizePieceName(preview.pieceName),
  });

  const samples = preview.batchSamples ?? [];
  const totalCount = preview.batchCount ?? samples.length;
  const canExpand = preview.isBatch && samples.length > COLLAPSED_ROWS;
  const shownCount = showAll
    ? samples.length
    : Math.min(samples.length, COLLAPSED_ROWS);
  const showCount = preview.isBatch && totalCount > shownCount;
  const approveText = approveLabel(preview);
  const entries = Object.entries(preview.input).filter(
    ([key]) => key !== 'auth',
  );

  const submit = (action: () => void) => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitted(true);
    action();
  };

  return (
    <StatusCard className="chat-question-gradient-border border-transparent shadow-glow-primary motion-safe:animate-none">
      <StatusCardHeader
        tile={
          preview.pieceName ? (
            <StatusCardTile kind="app" summary={summary} />
          ) : undefined
        }
        title={
          preview.isBatch && preview.batchCount !== undefined
            ? t(
                '{actionDisplayName} · {count, plural, =1 {1 item} other {# items}}',
                {
                  actionDisplayName: preview.actionDisplayName,
                  count: preview.batchCount,
                },
              )
            : preview.actionDisplayName
        }
        meta={cardMeta.join([
          summary?.displayName,
          preview.connectionLabel,
          preview.taskTitle &&
            t('Asked by {taskTitle}', { taskTitle: preview.taskTitle }),
        ])}
      />

      {preview.isBatch
        ? samples.length > 0 && (
            <BatchTable
              samples={samples}
              open={showAll}
              onOpenChange={setShowAll}
              contentId={tableId}
            />
          )
        : entries.length > 0 && (
            <KeyValueWell entries={entries} className="max-h-[50vh]" />
          )}

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-1">
        {showCount || canExpand ? (
          <div className="flex items-center gap-3">
            {showCount && (
              <span className="text-[13px] leading-5 text-gray-11">
                {t('{shown} of {total} items', {
                  shown: shownCount,
                  total: totalCount,
                })}
              </span>
            )}
            {canExpand && (
              <button
                type="button"
                aria-expanded={showAll}
                aria-controls={tableId}
                onClick={() => setShowAll((open) => !open)}
                className="rounded-sm text-sm font-medium text-accent-11 outline-none focus-visible:ring-1 focus-visible:ring-gray-8"
              >
                {showAll ? t('Show less') : t('Show all')}
              </button>
            )}
          </div>
        ) : (
          <span />
        )}
        <div className="ms-auto flex min-w-0 items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="shrink-0 px-3.5 font-normal"
            disabled={submitted}
            onClick={() => submit(onCancel)}
            type="button"
          >
            {t('Cancel')}
          </Button>
          <Button
            size="sm"
            className="min-w-0 px-3.5 font-medium"
            disabled={submitted}
            onClick={() => submit(onRun)}
            type="button"
          >
            <TextWithTooltip tooltipMessage={approveText}>
              <span className="block min-w-0">{approveText}</span>
            </TextWithTooltip>
          </Button>
        </div>
      </div>
    </StatusCard>
  );
}

function BatchTable({
  samples,
  open,
  onOpenChange,
  contentId,
}: BatchTableProps) {
  const columns = unionKeys(samples);
  const minWidth =
    COLUMN_MIN_WIDTHS.slice(0, columns.length).reduce(
      (sum, width) => sum + width,
      0,
    ) +
    Math.max(columns.length - COLUMN_MIN_WIDTHS.length, 0) * REST_COLUMN_WIDTH;
  const head = samples.slice(0, COLLAPSED_ROWS);
  const rest = samples.slice(COLLAPSED_ROWS);
  const headerRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const [collapsedHeight, setCollapsedHeight] = useState<number | null>(null);

  useLayoutEffect(() => {
    const header = headerRef.current;
    const rows = headRef.current;
    if (header && rows) {
      setCollapsedHeight(
        header.offsetHeight + rows.offsetHeight + BORDER_HEIGHT,
      );
    }
  }, [columns.length, head.length]);

  const maxHeight = open
    ? TABLE_MAX_HEIGHT
    : Math.min(collapsedHeight ?? TABLE_MAX_HEIGHT, TABLE_MAX_HEIGHT);

  return (
    <div
      className="overflow-auto rounded-lg border border-gray-4 transition-[max-height] duration-(--dur-move) ease-(--ease-ap-out) motion-reduce:transition-none"
      style={{ maxHeight: rest.length > 0 ? maxHeight : TABLE_MAX_HEIGHT }}
    >
      <div style={{ minWidth }}>
        <div ref={headerRef} className="sticky top-0 z-10 bg-gray-2">
          <RowsTable columns={columns} rows={[]} withHead />
        </div>
        <div ref={headRef}>
          <RowsTable columns={columns} rows={head} />
        </div>
        {rest.length > 0 && (
          <Collapsible open={open} onOpenChange={onOpenChange}>
            <CollapsibleContent
              id={contentId}
              forceMount
              className="data-[state=closed]:invisible data-[state=closed]:block data-[state=closed]:transition-[visibility] data-[state=closed]:delay-(--dur-move) data-[state=closed]:duration-0 motion-reduce:data-[state=closed]:delay-0"
            >
              <RowsTable columns={columns} rows={rest} />
            </CollapsibleContent>
          </Collapsible>
        )}
      </div>
    </div>
  );
}

function RowsTable({ columns, rows, withHead }: RowsTableProps) {
  return (
    <table className="w-full table-fixed border-collapse text-sm">
      <colgroup>
        {columns.map((column, i) => (
          <col key={column} style={{ width: COLUMN_WIDTHS[i] }} />
        ))}
      </colgroup>
      {withHead && (
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column}
                scope="col"
                className="truncate px-3 py-2.5 text-start text-[13px] leading-5 font-medium text-gray-11"
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
      )}
      <tbody>
        {rows.map((row, rowIndex) => (
          <tr key={rowIndex} className="border-t border-gray-4">
            {columns.map((column) => {
              const text = cellText(row[column]);
              return (
                <td key={column} className="px-3 py-2.5 text-gray-12">
                  <TextWithTooltip tooltipMessage={text}>
                    <div className="truncate">{text}</div>
                  </TextWithTooltip>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function approveLabel(preview: ActionPreviewEvent): string {
  const title = preview.actionDisplayName;
  const isShortVerb =
    Boolean(preview.pieceName) &&
    title.length <= MAX_VERB_LENGTH &&
    !/[_:—]/.test(title);
  return isShortVerb ? title : t('Run');
}

function unionKeys(samples: Record<string, unknown>[]): string[] {
  const keys: string[] = [];
  for (const sample of samples) {
    for (const key of Object.keys(sample)) {
      if (key !== 'auth' && !keys.includes(key)) keys.push(key);
    }
  }
  return keys;
}

function cellText(value: unknown): string {
  if (value == null) return '';
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
}

const COLLAPSED_ROWS = 3;
const MAX_VERB_LENGTH = 24;
const TABLE_MAX_HEIGHT = 360;
const BORDER_HEIGHT = 2;
const COLUMN_WIDTHS = [
  'min(220px, 45%)',
  'min(110px, 27.5%)',
  'min(110px, 27.5%)',
];
const COLUMN_MIN_WIDTHS = [120, 80, 80];
const REST_COLUMN_WIDTH = 110;

type ActionPreviewCardProps = {
  preview: ActionPreviewEvent;
  onRun: () => void;
  onCancel: () => void;
};

type BatchTableProps = {
  samples: Record<string, unknown>[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contentId: string;
};

type RowsTableProps = {
  columns: string[];
  rows: Record<string, unknown>[];
  withHead?: boolean;
};
