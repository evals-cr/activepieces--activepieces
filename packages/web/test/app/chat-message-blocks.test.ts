import { describe, expect, it } from 'vitest';

import {
  buildMessageBlocks,
  isCardGroupOpenByDefault,
  OutcomeCardBlock,
} from '@/app/routes/chat-with-ai/lib/message-blocks';
import { ToolCallMeta } from '@/features/chat/lib/chat-store';
import { ChatUIMessage } from '@/features/chat/lib/chat-types';

describe('buildMessageBlocks batch progress', () => {
  it('shows live progress while streaming and pending', () => {
    const { blocks } = build({ state: 'input-available', isStreaming: true });
    expect(blocks.map((b) => b.kind)).toContain('batch-progress');
    expect(blocks.map((b) => b.kind)).not.toContain('card-skeleton');
  });

  it('shows the failed skeleton on output-error, not live progress', () => {
    const { blocks } = build({ state: 'output-error', isStreaming: true });
    expect(blocks.map((b) => b.kind)).not.toContain('batch-progress');
    expect(skeletonPhase(blocks)).toBe('failed');
  });

  it('shows the failed skeleton when the stream stopped without output', () => {
    const { blocks } = build({ state: 'input-available', isStreaming: false });
    expect(blocks.map((b) => b.kind)).not.toContain('batch-progress');
    expect(skeletonPhase(blocks)).toBe('failed');
  });
});

describe('isCardGroupOpenByDefault', () => {
  const cards: OutcomeCardBlock[] = [
    { kind: 'action-receipt', toolCallId: 'a' },
    { kind: 'action-receipt', toolCallId: 'b' },
  ];

  it('opens when any receipt failed', () => {
    expect(
      isCardGroupOpenByDefault({
        cards,
        toolCallMeta: { a: receipt('done'), b: receipt('failed') },
      }),
    ).toBe(true);
  });

  it('stays closed when all receipts are done', () => {
    expect(
      isCardGroupOpenByDefault({
        cards,
        toolCallMeta: { a: receipt('done'), b: receipt('done') },
      }),
    ).toBe(false);
  });
});

function build({
  state,
  isStreaming,
}: {
  state: 'input-available' | 'output-error';
  isStreaming: boolean;
}) {
  const parts = [
    {
      type: 'tool-ap_execute_action',
      toolCallId: 't1',
      state,
      input: {
        pieceName: '@activepieces/piece-gmail',
        actionName: 'gmail_send_email',
        items: [{ to: 'a@b.c' }],
      },
      ...(state === 'output-error' ? { errorText: 'boom' } : {}),
    },
  ] as unknown as ChatUIMessage['parts'];
  return buildMessageBlocks({
    parts,
    isStreaming,
    toolCallMeta: {
      t1: {
        batchProgress: {
          label: 'Sending',
          total: 40,
          completed: 23,
          succeeded: 23,
          failed: 0,
          done: false,
          results: [],
        },
      },
    } as unknown as Record<string, ToolCallMeta>,
    claimedBuildIds: new Set(),
  });
}

function skeletonPhase(blocks: ReturnType<typeof build>['blocks']) {
  const skeleton = blocks.find((b) => b.kind === 'card-skeleton');
  return skeleton?.kind === 'card-skeleton' ? skeleton.phase : undefined;
}

function receipt(status: 'done' | 'failed'): ToolCallMeta {
  return { actionReceipt: { status } } as unknown as ToolCallMeta;
}
