import { t } from 'i18next';
import { motion } from 'motion/react';
import { memo } from 'react';

import { CopyButton } from '@/components/custom/clipboard/copy-button';
import {
  Message,
  MessageAction,
  MessageActions,
  MessageContent as PromptKitMessageContent,
} from '@/components/prompt-kit/message';
import { ChatUIMessage } from '@/features/chat/lib/chat-types';
import { MOTION } from '@/features/workspace/lib/chat-layout';
import { cn } from '@/lib/utils';

import { getTextFromParts } from '../lib/message-parsers';

import { SentFileChip } from './file-chip';

export const UserMessage = memo(function UserMessage({
  message,
  isLastMessage = false,
}: {
  message: ChatUIMessage;
  isLastMessage?: boolean;
}) {
  const content = getTextFromParts(message.parts);
  const files = message.parts
    .filter(
      (
        p,
      ): p is {
        type: 'file';
        filename: string;
        mediaType: string;
        url: string;
      } =>
        p.type === 'file' && 'filename' in p && typeof p.filename === 'string',
    )
    .map((p) => ({ name: p.filename, mediaType: p.mediaType, url: p.url }));

  const isFromHistory = message.id.startsWith('hist-');

  return (
    <motion.div
      className="flex justify-end py-3 group/msg"
      initial={isFromHistory ? false : { opacity: 0, x: 8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: MOTION.base, ease: MOTION.easeOut }}
    >
      <div className="max-w-[80%]">
        {files.length > 0 && (
          <div className="mb-2 flex flex-wrap justify-end gap-2">
            {files.map((file, index) => (
              <SentFileChip
                key={`${index}-${file.name}`}
                name={file.name}
                mediaType={file.mediaType}
                url={file.url}
              />
            ))}
          </div>
        )}
        {content.trim().length > 0 && (
          <Message className="flex-row-reverse">
            <div className="max-w-[520px] rounded-2xl bg-gray-4 px-3.5 py-2.5 text-[15px] leading-6">
              <PromptKitMessageContent markdown>
                {content}
              </PromptKitMessageContent>
            </div>
          </Message>
        )}
        {content.trim().length > 0 && (
          <MessageActions
            className={cn(
              'justify-end mt-1 transition-opacity duration-(--dur-micro) ease-[ease]',
              isLastMessage
                ? 'opacity-100'
                : 'opacity-0 group-hover/msg:opacity-100 focus-within:opacity-100',
            )}
          >
            <MessageAction tooltip={t('Copy')}>
              <CopyButton
                value={content}
                variant="ghost"
                size="icon-xs"
                withoutTooltip
                className="h-6 w-6"
              />
            </MessageAction>
          </MessageActions>
        )}
      </div>
    </motion.div>
  );
});
