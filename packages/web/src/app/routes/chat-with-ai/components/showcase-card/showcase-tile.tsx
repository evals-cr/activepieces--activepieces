import { motion } from 'motion/react';

import { TextWithTooltip } from '@/components/custom/text-with-tooltip';
import { piecesHooks } from '@/features/pieces/hooks/pieces-hooks';
import { MOTION } from '@/features/workspace/lib/chat-layout';
import { cn } from '@/lib/utils';

import { normalizePieceName } from '../../lib/message-parsers';
import { StatusCardTile } from '../chat-ui/status-card';
import { DynamicLucideIcon } from '../question-inputs/question-icon';

export function ShowcaseTile({
  tile,
  index,
  animate,
  streaming = false,
  onSendPrompt,
}: {
  tile: ShowcaseTileData;
  index: number;
  animate: boolean;
  streaming?: boolean;
  onSendPrompt?: (text: string) => void;
}) {
  const { summary } = piecesHooks.usePieceSummary({
    name: tile?.app ? normalizePieceName(tile.app) : '',
  });

  if (tile == null || typeof tile !== 'object') {
    return null;
  }
  const clickable = Boolean(tile.title) && Boolean(onSendPrompt);

  const className = cn(
    'flex min-w-0 items-center gap-3 rounded-[10px] border border-gray-5 px-3 py-2.5 text-left',
    clickable &&
      'cursor-pointer outline-none transition-colors duration-(--dur-micro) ease-[ease] hover:bg-gray-3 focus-visible:ring-1 focus-visible:ring-gray-8',
  );

  const iconPending = streaming && !tile.app && !tile.icon;

  const body = (
    <>
      {iconPending ? (
        <span className="size-10 shrink-0 animate-pulse rounded-[10px] bg-gray-3" />
      ) : tile.app ? (
        <StatusCardTile kind="app" summary={summary} />
      ) : (
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-gray-5 text-gray-11"
        >
          <DynamicLucideIcon
            name={tile.icon ?? 'sparkles'}
            className="size-5"
          />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <TextWithTooltip tooltipMessage={tile.title}>
          <p className="truncate text-sm text-gray-12">{tile.title}</p>
        </TextWithTooltip>
        <p className="line-clamp-1 text-[13px] leading-5 text-gray-11">
          {tile.description}
        </p>
      </div>
    </>
  );

  const motionProps = {
    initial: animate && streaming ? { opacity: 0, y: 4 } : false,
    animate: { opacity: 1, y: 0 },
    transition: {
      duration: MOTION.base,
      delay: index * STAGGER_S,
      ease: MOTION.easeOut,
    },
  };

  if (clickable && onSendPrompt) {
    return (
      <motion.button
        type="button"
        onClick={() => onSendPrompt(tile.title)}
        className={className}
        {...motionProps}
      >
        {body}
      </motion.button>
    );
  }

  return (
    <motion.div className={className} {...motionProps}>
      {body}
    </motion.div>
  );
}

export type ShowcaseTileData = {
  title: string;
  description: string;
  app?: string;
  icon?: string;
};

const STAGGER_S = 0.03;
