import { motion, useReducedMotion } from 'motion/react';

import { MOTION } from '@/features/workspace/lib/chat-layout';

import { StatusCard, StatusCardHeader } from '../chat-ui/status-card';

import { ShowcaseTile, ShowcaseTileData } from './showcase-tile';

const MAX_TILES = 4;

export function ShowcaseCard({
  content,
  onSendPrompt,
  streaming = false,
}: {
  content: ShowcaseContent;
  onSendPrompt?: (text: string) => void;
  streaming?: boolean;
}) {
  const reducedMotion = useReducedMotion();
  const animate = !reducedMotion;

  const tiles = (Array.isArray(content?.tiles) ? content.tiles : []).slice(
    0,
    MAX_TILES,
  );
  const hasHeadline = content.headline.trim().length > 0;
  if (!streaming && tiles.length === 0) {
    return null;
  }
  const isGrid = content.layout === 'grid';

  return (
    <motion.div
      initial={animate && streaming ? { opacity: 0, y: 4, scale: 0.98 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: MOTION.base, ease: MOTION.easeOut }}
    >
      <StatusCard className="motion-safe:animate-none">
        {isGrid &&
          (hasHeadline ? (
            <StatusCardHeader title={content.headline} meta={content.subhead} />
          ) : (
            streaming && (
              <div className="h-5 w-32 animate-pulse rounded-md bg-gray-3" />
            )
          ))}
        <div
          className={
            isGrid
              ? 'grid grid-cols-[repeat(auto-fill,minmax(min(300px,100%),1fr))] gap-2'
              : 'flex flex-col gap-2'
          }
        >
          {tiles.map((tile, i) => (
            <ShowcaseTile
              key={i}
              tile={tile}
              index={i}
              animate={animate}
              streaming={streaming}
              onSendPrompt={onSendPrompt}
            />
          ))}
          {streaming && tiles.length === 0 && (
            <div className="flex w-full animate-pulse items-center gap-3 rounded-[10px] border border-gray-5 px-3 py-2.5">
              <div className="size-10 shrink-0 rounded-[10px] bg-gray-3" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-4 w-1/3 rounded-md bg-gray-3" />
                <div className="h-3 w-3/5 rounded-md bg-gray-3" />
              </div>
            </div>
          )}
        </div>
      </StatusCard>
    </motion.div>
  );
}

export type ShowcaseContent = {
  headline: string;
  subhead?: string;
  layout?: 'grid' | 'list';
  tiles: ShowcaseTileData[];
};
