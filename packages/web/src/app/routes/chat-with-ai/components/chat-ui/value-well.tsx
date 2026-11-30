import { t } from 'i18next';
import { useState } from 'react';

import { TextWithTooltip } from '@/components/custom/text-with-tooltip';
import { cn } from '@/lib/utils';

export function KeyValueWell({ entries, className }: KeyValueWellProps) {
  return (
    <div
      className={cn(
        'min-w-0 overflow-y-auto rounded-lg border border-gray-4 bg-gray-2',
        className,
      )}
    >
      {entries.map(([key, value]) => {
        const text = formatValue(value);
        return (
          <div
            key={key}
            className="flex gap-3 border-b border-gray-4 px-3 py-2.5 last:border-b-0"
          >
            <span className="w-28 shrink-0 break-words text-sm text-gray-11">
              {key}
            </span>
            <TextWithTooltip tooltipMessage={text}>
              <div className="line-clamp-2 min-w-0 flex-1 break-words whitespace-pre-line text-sm text-gray-12">
                {text}
              </div>
            </TextWithTooltip>
          </div>
        );
      })}
    </div>
  );
}

export function TextWell({ text, className }: TextWellProps) {
  const [expanded, setExpanded] = useState(false);
  const long = text.length > LONG_TEXT_LENGTH;
  return (
    <div
      className={cn(
        'min-w-0 overflow-y-auto rounded-lg border border-gray-4 bg-gray-2 px-3 py-2.5',
        className,
      )}
    >
      <p
        className={cn(
          'break-words text-sm leading-5.5 text-gray-12',
          long && !expanded && 'line-clamp-6',
        )}
      >
        {text}
      </p>
      {long && (
        <button
          type="button"
          onClick={() => setExpanded((open) => !open)}
          className="mt-1 text-sm font-medium text-accent-11 outline-none focus-visible:ring-1 focus-visible:ring-gray-8"
        >
          {expanded ? t('Show less') : t('Show more')}
        </button>
      )}
    </div>
  );
}

function formatValue(value: unknown): string {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (Array.isArray(value) && value.every(isScalar)) {
    return value.map(String).join(', ');
  }
  return JSON.stringify(value);
}

function isScalar(value: unknown): boolean {
  return (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  );
}

const LONG_TEXT_LENGTH = 360;

type KeyValueWellProps = {
  entries: Array<[string, unknown]>;
  className?: string;
};

type TextWellProps = {
  text: string;
  className?: string;
};
