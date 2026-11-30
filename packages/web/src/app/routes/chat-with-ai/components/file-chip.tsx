import { t } from 'i18next';
import { LucideIcon, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

import { TextWithTooltip } from '@/components/custom/text-with-tooltip';
import { focusRing } from '@/features/chat/lib/focus-ring';
import { MOTION } from '@/features/workspace/lib/chat-layout';
import { cn } from '@/lib/utils';

import { fileUtils } from '../lib/file-utils';

export function ComposerFileChip({
  file,
  onRemove,
}: {
  file: File;
  onRemove: () => void;
}) {
  const reduced = useReducedMotion();
  const kind = fileUtils.kindOf({ name: file.name, mediaType: file.type });
  return (
    <motion.div
      className="flex h-12 items-center gap-2.5 rounded-[10px] border border-gray-6 bg-panel pr-2 pl-1.5"
      onClick={(event) => event.stopPropagation()}
      layout={reduced ? false : 'position'}
      transition={{ layout: { duration: MOTION.fast, ease: 'easeInOut' } }}
      initial={{ opacity: 0, scale: reduced ? 1 : 0.97 }}
      animate={{
        opacity: 1,
        scale: 1,
        transition: { duration: MOTION.base, ease: MOTION.easeOut },
      }}
      exit={{
        opacity: 0,
        transition: {
          duration: reduced ? 0 : MOTION.fast,
          ease: MOTION.easeOut,
        },
      }}
    >
      {kind.isImage ? (
        <FileObjectThumb file={file} className="size-[34px] rounded-[7px]" />
      ) : (
        <FileIconThumb
          icon={kind.icon}
          className="size-[34px] rounded-[7px] bg-gray-3"
        />
      )}
      <div className="flex min-w-0 max-w-[180px] flex-col">
        <TextWithTooltip tooltipMessage={file.name}>
          <span className="truncate text-[13px] leading-4.5 text-gray-12">
            {file.name}
          </span>
        </TextWithTooltip>
        <span className="truncate text-xs leading-4 text-gray-10">
          {kind.label} · {fileUtils.formatSize({ bytes: file.size })}
        </span>
      </div>
      <button
        type="button"
        aria-label={t('Remove file')}
        onClick={onRemove}
        className={cn(
          'flex size-6 shrink-0 items-center justify-center rounded-md text-gray-10 transition-colors duration-(--dur-micro) ease-[ease] hover:text-gray-12',
          focusRing,
        )}
      >
        <X className="size-3" />
      </button>
    </motion.div>
  );
}

export function SentFileChip({
  name,
  mediaType,
  url,
}: {
  name: string;
  mediaType: string;
  url: string;
}) {
  const kind = fileUtils.kindOf({ name, mediaType });
  return (
    <div className="flex items-center gap-2.5 rounded-[10px] border border-gray-6 bg-panel py-1.5 pr-3 pl-1.5">
      {kind.isImage && url !== '' ? (
        <img
          src={url}
          alt=""
          className="size-9 shrink-0 rounded-lg border border-gray-5 bg-gray-3 object-cover"
        />
      ) : (
        <FileIconThumb
          icon={kind.icon}
          className="size-9 rounded-lg border border-gray-5 bg-gray-3"
        />
      )}
      <div className="flex min-w-0 max-w-[180px] flex-col">
        <TextWithTooltip tooltipMessage={name}>
          <span className="truncate text-sm leading-5 text-gray-12">
            {name}
          </span>
        </TextWithTooltip>
        <span className="text-[13px] leading-5 text-gray-11">{kind.label}</span>
      </div>
    </div>
  );
}

function FileIconThumb({
  icon: Icon,
  className,
}: {
  icon: LucideIcon;
  className: string;
}) {
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center text-gray-11',
        className,
      )}
    >
      <Icon className="size-4" />
    </span>
  );
}

function FileObjectThumb({
  file,
  className,
}: {
  file: File;
  className: string;
}) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  return (
    <span className={cn('shrink-0 overflow-hidden bg-gray-3', className)}>
      {url !== null && (
        <img src={url} alt="" className="size-full object-cover" />
      )}
    </span>
  );
}
