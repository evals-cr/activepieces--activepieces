import {
  BuildPlanEvent,
  BuildPlanStep,
  flowStructureUtil,
  PopulatedFlow,
} from '@activepieces/shared';
import { t } from 'i18next';
import { ChevronDown, Workflow } from 'lucide-react';
import { motion } from 'motion/react';
import { ReactNode, useMemo, useState } from 'react';

import { LogoPlate } from '@/components/custom/logo-plate';
import { TextWithTooltip } from '@/components/custom/text-with-tooltip';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent } from '@/components/ui/collapsible';
import { chatStoreSelectors } from '@/features/chat/lib/chat-store';
import { useChatStoreContext } from '@/features/chat/lib/chat-store-context';
import { flowHooks } from '@/features/flows/hooks/flow-hooks';
import { piecesHooks } from '@/features/pieces/hooks/pieces-hooks';
import { extractPieceNamesAndCoreMetadata } from '@/features/pieces/utils/step-utils';
import { MOTION } from '@/features/workspace/lib/chat-layout';
import { chatPanelUtils } from '@/features/workspace/lib/chat-panel-open';
import { authenticationSession } from '@/lib/authentication-session';
import { domUtils } from '@/lib/dom-utils';
import { ChatStatus } from '@/lib/statuses';
import { cn } from '@/lib/utils';

import { ChatStatusIcon, ChatStatusText } from './chat-ui/chat-status';
import {
  StatusCard,
  StatusCardHeader,
  StatusCardTile,
} from './chat-ui/status-card';

const MAX_LOGOS = 4;

export function FlowBuildCard({
  buildId,
  onSendPrompt,
  activity,
}: {
  buildId: string;
  onSendPrompt?: (text: string) => void;
  activity?: ReactNode;
}) {
  const build = useChatStoreContext((s) =>
    chatStoreSelectors.buildById({ state: s, buildId }),
  );

  if (!build || build.phase === 'detecting') {
    return activity ? <>{activity}</> : null;
  }

  return (
    <div className="flex flex-col gap-3">
      <BuildCard build={build} onSendPrompt={onSendPrompt} />
      {activity && <div className="min-w-0">{activity}</div>}
    </div>
  );
}

function BuildCard({
  build,
  onSendPrompt,
}: {
  build: BuildPlanEvent;
  onSendPrompt?: (text: string) => void;
}) {
  const [userOpen, setUserOpen] = useState<boolean | null>(null);
  const [turnedOn, setTurnedOn] = useState(false);

  const isDone = build.phase === 'done';
  const isFailed = build.phase === 'failed';
  const isOpen = userOpen ?? !isDone;
  const projectId = build.projectId ?? authenticationSession.getProjectId();
  const { data: flowData } = flowHooks.useChatCardFlow({
    flowId: isDone || isFailed ? build.flowId : undefined,
  });
  const canOpenInBuilder =
    !!build.flowId && !!projectId && !flowData?.isGone && (isDone || isFailed);
  const canTurnOn = isDone && !!build.flowId && !!projectId;

  const actions = (
    <>
      {canOpenInBuilder && (
        <OpenInBuilderButton
          projectId={projectId}
          flowId={build.flowId!}
          primary={false}
        />
      )}
      {canTurnOn && (
        <Button
          size="sm"
          className="px-3.5 font-medium"
          disabled={!onSendPrompt || turnedOn}
          onClick={() => {
            setTurnedOn(true);
            onSendPrompt?.(
              t('Publish and enable the automation so it runs live'),
            );
          }}
        >
          {t('Turn on')}
        </Button>
      )}
    </>
  );
  const hasDoneActions = canOpenInBuilder || canTurnOn;

  return (
    <motion.div
      initial={{ opacity: 0, y: 4, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: MOTION.base, ease: MOTION.easeOut }}
    >
      <StatusCard className="gap-0 motion-safe:animate-none">
        <StatusCardHeader
          tile={<StatusCardTile kind="bits" icon={Workflow} />}
          title={build.tagline ?? build.flowName ?? t('New flow')}
          meta={buildMeta({ build })}
          trailing={
            isDone ? (
              <>
                <FlowAppLogos flow={flowData?.flow ?? null} />
                {hasDoneActions && (
                  <div className="hidden items-center gap-2 @chat-sm/chat:flex">
                    {actions}
                  </div>
                )}
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-label={t('Steps')}
                  className="flex shrink-0 items-center rounded-md outline-none focus-visible:ring-1 focus-visible:ring-gray-8"
                  onClick={() => setUserOpen(!isOpen)}
                >
                  <ChevronDown
                    aria-hidden
                    className={cn(
                      'size-4 text-gray-9 transition-[rotate] duration-(--dur-base) ease-(--ease-ap-out) motion-reduce:transition-none',
                      isOpen && 'rotate-180',
                    )}
                  />
                </button>
              </>
            ) : (
              <ChatStatusText
                status={isFailed ? ChatStatus.FAILED : ChatStatus.WORKING}
              />
            )
          }
        />
        {isDone && hasDoneActions && (
          <div className="mt-3 flex items-center justify-end gap-2 @chat-sm/chat:hidden">
            {actions}
          </div>
        )}
        <Collapsible open={isOpen}>
          <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down motion-reduce:animate-none">
            <ul className="mt-3 flex flex-col">
              {build.steps.map((step) => (
                <BuildStepRow key={step.id} step={step} />
              ))}
            </ul>
            {isFailed && canOpenInBuilder && (
              <div className="flex justify-end pt-4">
                <OpenInBuilderButton
                  projectId={projectId}
                  flowId={build.flowId!}
                  primary
                />
              </div>
            )}
          </CollapsibleContent>
        </Collapsible>
      </StatusCard>
    </motion.div>
  );
}

function buildMeta({ build }: { build: BuildPlanEvent }): string {
  const total = build.steps.length;
  switch (build.phase) {
    case 'testing':
      return t('New flow · testing');
    case 'done':
      return total === 1
        ? t('New flow · 1 step')
        : t('New flow · {count} steps', { count: total });
    case 'failed': {
      const failedIndex = build.steps.findIndex((s) => s.status === 'failed');
      return failedIndex === -1
        ? t('New flow · stopped')
        : t('New flow · stopped at step {current} of {total}', {
            current: failedIndex + 1,
            total,
          });
    }
    default: {
      const activeIndex = build.steps.findIndex((s) => s.status !== 'done');
      return t('New flow · step {current} of {total}', {
        current: activeIndex === -1 ? total : activeIndex + 1,
        total,
      });
    }
  }
}

function FlowAppLogos({ flow }: { flow: PopulatedFlow | null }) {
  const pieceNames = useMemo(
    () =>
      flow
        ? extractPieceNamesAndCoreMetadata(
            flowStructureUtil.getAllSteps(flow.version.trigger),
            true,
          ).pieceNames
        : [],
    [flow],
  );
  const { summaries } = piecesHooks.usePieceSummariesByNames({
    names: pieceNames,
  });

  if (summaries.length === 0) return null;
  const extra = summaries.length - MAX_LOGOS;

  return (
    <motion.div
      className="flex shrink-0 items-center gap-1"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: MOTION.base, ease: MOTION.easeOut }}
    >
      {summaries.slice(0, MAX_LOGOS).map((piece) => (
        <LogoPlate
          key={piece.name}
          src={piece.logoUrl}
          alt={piece.displayName}
          title={piece.displayName}
          size="xxs"
          className="bg-transparent"
        />
      ))}
      {extra > 0 && <span className="text-xs text-gray-11">+{extra}</span>}
    </motion.div>
  );
}

function OpenInBuilderButton({
  projectId,
  flowId,
  primary,
}: {
  projectId: string;
  flowId: string;
  primary: boolean;
}) {
  const route = `/projects/${projectId}/flows/${flowId}`;
  return (
    <Button
      asChild
      size="sm"
      variant={primary ? 'default' : 'ghost'}
      className={cn(
        'px-3.5',
        primary
          ? 'font-medium'
          : 'border border-gray-6 text-gray-12 hover:bg-gray-3',
      )}
    >
      <a
        href={route}
        onClick={(event) => {
          if (!domUtils.isPlainLeftClick(event)) return;
          if (
            chatPanelUtils.openBeside({ route, push: true, name: t('Flow') })
          ) {
            event.preventDefault();
          }
        }}
      >
        {t('Open in builder')}
      </a>
    </Button>
  );
}

function BuildStepRow({ step }: { step: BuildPlanStep }) {
  return (
    <motion.li
      className="flex items-center gap-3 border-t border-gray-4 py-2.5"
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: MOTION.base, ease: MOTION.easeOut }}
    >
      <BuildStepIcon status={step.status} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TextWithTooltip tooltipMessage={step.label}>
          <div
            className={cn(
              'line-clamp-2 break-words text-sm',
              step.status === 'pending' ? 'text-gray-9' : 'text-gray-12',
            )}
          >
            {step.label}
          </div>
        </TextWithTooltip>
        {step.status === 'failed' && step.error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: MOTION.base, ease: MOTION.easeOut }}
          >
            <TextWithTooltip tooltipMessage={step.error}>
              <div className="line-clamp-2 break-words text-[13px] leading-5 text-danger-11">
                {step.error}
              </div>
            </TextWithTooltip>
          </motion.div>
        )}
      </div>
    </motion.li>
  );
}

function BuildStepIcon({ status }: { status: BuildPlanStep['status'] }) {
  switch (status) {
    case 'done':
      return (
        <svg viewBox="0 0 16 16" aria-hidden className="size-4 shrink-0">
          <circle cx="8" cy="8" r="7" className="fill-success-9" />
          <path
            d="M5 8.2l2 2 4-4.2"
            fill="none"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-white"
          />
        </svg>
      );
    case 'in_progress':
      return <ChatStatusIcon status={ChatStatus.WORKING} />;
    case 'failed':
      return <ChatStatusIcon status={ChatStatus.FAILED} />;
    case 'pending':
    default:
      return (
        <svg viewBox="0 0 16 16" aria-hidden className="size-4 shrink-0">
          <circle
            cx="8"
            cy="8"
            r="6.25"
            fill="none"
            strokeWidth="1.5"
            className="stroke-gray-7"
          />
        </svg>
      );
  }
}
