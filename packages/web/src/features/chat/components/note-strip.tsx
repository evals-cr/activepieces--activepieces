import { t } from 'i18next';
import { LucideIcon, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ReactNode } from 'react';

import { MOTION } from '@/features/workspace/lib/chat-layout';
import { cn } from '@/lib/utils';

export function NoteStrip({
  icon: Icon,
  tone = 'info',
  children,
  secondary,
  trailing,
  onDismiss,
}: NoteStripProps) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      role="status"
      aria-live="polite"
      className="flex h-9 w-full min-w-0 shrink-0 items-center gap-2 rounded-xl bg-gray-3 pr-2 pl-[18px]"
      {...noteStripMotion(reduced)}
    >
      <Icon
        aria-hidden
        className={cn(
          'size-3.5 shrink-0',
          tone === 'warning' ? 'text-warning-11' : 'text-gray-10',
        )}
      />
      <span className="min-w-0 flex-1 truncate text-[13px] leading-4.5 text-gray-12">
        {children}
      </span>
      {secondary !== undefined && (
        <span className="shrink-0 text-xs leading-4 text-gray-10 max-sm:hidden">
          {secondary}
        </span>
      )}
      {trailing}
      {onDismiss !== undefined && (
        <button
          type="button"
          aria-label={t('Cancel')}
          onClick={onDismiss}
          className="flex size-6 shrink-0 items-center justify-center rounded-md text-gray-10 transition-colors duration-(--dur-micro) ease-[ease] hover:text-gray-12"
        >
          <X className="size-3" />
        </button>
      )}
    </motion.div>
  );
}

export function NoteStripButton({
  onClick,
  children,
}: {
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-6.5 shrink-0 rounded-lg border border-gray-6 bg-panel px-2.5 text-xs text-gray-12 transition-colors duration-(--dur-micro) ease-[ease] hover:bg-gray-2"
    >
      {children}
    </button>
  );
}

export function noteStripMotion(reduced: boolean | null) {
  const rise = reduced ? 0 : NOTE_RISE_PX;
  return {
    initial: { opacity: 0, y: rise },
    animate: {
      opacity: 1,
      y: 0,
      transition: { duration: MOTION.base, ease: MOTION.easeOut },
    },
    exit: {
      opacity: 0,
      y: rise,
      transition: { duration: MOTION.fast, ease: MOTION.easeOut },
    },
  };
}

const NOTE_RISE_PX = 4;

type NoteStripProps = {
  icon: LucideIcon;
  tone?: 'info' | 'warning';
  children: ReactNode;
  secondary?: string;
  trailing?: ReactNode;
  onDismiss?: () => void;
};
