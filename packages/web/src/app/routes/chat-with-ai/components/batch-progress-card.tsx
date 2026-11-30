import { BatchProgressData } from '@activepieces/shared';
import { t } from 'i18next';
import { useState } from 'react';

import { piecesHooks } from '@/features/pieces/hooks/pieces-hooks';
import { ChatStatus } from '@/lib/statuses';
import { cn } from '@/lib/utils';

import { normalizePieceName } from '../lib/message-parsers';

import { cardMeta } from './chat-ui/card-meta';
import { ChatStatusText } from './chat-ui/chat-status';
import {
  StatusCard,
  StatusCardHeader,
  StatusCardTile,
} from './chat-ui/status-card';

export function BatchProgressCard({
  progress,
  pieceName,
}: {
  progress: BatchProgressData;
  pieceName?: string;
}) {
  const { summary } = piecesHooks.usePieceSummary({
    name: normalizePieceName(pieceName ?? ''),
  });
  const hasFailures = progress.failed > 0;
  const failedResults = progress.results
    .filter((r) => !r.success)
    .sort((a, b) => a.index - b.index);

  return (
    <StatusCard>
      <StatusCardHeader
        tile={<StatusCardTile kind="app" summary={summary} />}
        title={progress.label}
        meta={cardMeta.join([summary?.displayName, progressText(progress)])}
        trailing={<BatchStatus progress={progress} />}
      />
      <SplitBar progress={progress} />
      {progress.done && hasFailures && <FailedRows results={failedResults} />}
    </StatusCard>
  );
}

function BatchStatus({ progress }: { progress: BatchProgressData }) {
  if (!progress.done) {
    return (
      <span role="status">
        <ChatStatusText status={ChatStatus.WORKING}>
          {t('{count} of {total}', {
            count: progress.completed,
            total: progress.total,
          })}
        </ChatStatusText>
      </span>
    );
  }
  if (progress.failed > 0) {
    return (
      <ChatStatusText status={ChatStatus.FAILED}>
        {t('{count} failed', { count: progress.failed })}
      </ChatStatusText>
    );
  }
  return <ChatStatusText status={ChatStatus.DONE} />;
}

function progressText(progress: BatchProgressData): string | undefined {
  if (progress.done) {
    return t('{done} of {total} done', {
      done: progress.succeeded,
      total: progress.total,
    });
  }
  return cardMeta.join([
    t('{count} done', { count: progress.succeeded }),
    progress.failed > 0 && t('{count} failed', { count: progress.failed }),
  ]);
}

function SplitBar({ progress }: { progress: BatchProgressData }) {
  const pending = Math.max(
    progress.total - progress.succeeded - progress.failed,
    0,
  );
  return (
    <div
      role="progressbar"
      aria-label={progress.label}
      aria-valuemin={0}
      aria-valuemax={progress.total}
      aria-valuenow={progress.completed}
      className="flex gap-0.5 pt-1"
    >
      <BarSegment count={progress.succeeded} className="bg-success-9" />
      <BarSegment count={progress.failed} className="bg-danger-9" />
      <BarSegment count={pending} className="bg-gray-4" />
    </div>
  );
}

function BarSegment({
  count,
  className,
}: {
  count: number;
  className: string;
}) {
  if (count <= 0) return null;
  return (
    <div
      className={cn(
        'h-1 min-w-0 rounded-xs transition-[flex-grow] duration-(--dur-move) ease-(--ease-ap-out) motion-reduce:transition-none',
        className,
      )}
      style={{ flexGrow: count, flexBasis: 0 }}
    />
  );
}

function FailedRows({ results }: { results: BatchProgressData['results'] }) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? results : results.slice(0, VISIBLE_FAILED_ROWS);
  const hidden = results.length > VISIBLE_FAILED_ROWS;

  return (
    <div className="flex flex-col">
      {visible.map((r) => (
        <div
          key={r.index}
          className="flex items-start gap-3 border-b border-gray-4 py-2.5 last:border-b-0"
        >
          <span className="w-16 shrink-0 text-sm text-gray-12">
            {t('Item {number}', { number: r.index + 1 })}
          </span>
          <span className="min-w-0 flex-1 break-words text-end text-sm text-danger-11">
            {cleanErrorText(r.error ?? t('Unknown error'))}
          </span>
        </div>
      ))}
      {hidden && (
        <button
          type="button"
          onClick={() => setExpanded((open) => !open)}
          className="self-start pt-2.5 text-sm font-medium text-accent-11 outline-none focus-visible:ring-1 focus-visible:ring-gray-8"
        >
          {expanded
            ? t('Show less')
            : t('Show all {count}', { count: results.length })}
        </button>
      )}
    </div>
  );
}

function cleanErrorText(text: string): string {
  return text.replace(/^[❌⏳✅]\s*/, '');
}

const VISIBLE_FAILED_ROWS = 5;
