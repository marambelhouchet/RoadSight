'use client';

import { useRef, type KeyboardEvent } from 'react';
import { Icon } from './icon';
import { useLocale } from '@/lib/i18n/locale-provider';
import { cn } from '@/lib/utils';

export type SegmentOption<T extends string> = { value: T; label: string; icon?: string };

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  const { locale } = useLocale();
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const selected = Math.max(0, options.findIndex((option) => option.value === value));
  const direction = locale === 'ar' ? -1 : 1;

  function moveTo(index: number) {
    const wrapped = (index + options.length) % options.length;
    onChange(options[wrapped].value);
    buttons.current[wrapped]?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key === 'Home') {
      event.preventDefault();
      moveTo(0);
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      moveTo(options.length - 1);
      return;
    }
    const step: Record<string, number> = {
      ArrowDown: 1,
      ArrowUp: -1,
      ArrowRight: direction,
      ArrowLeft: -direction,
    };
    const delta = step[event.key];
    if (delta === undefined) return;
    event.preventDefault();
    moveTo(index + delta);
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('relative grid rounded-full bg-on-primary/15 p-1', className)}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-1 start-1 rounded-full bg-surface-container shadow-lg transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none"
        style={{
          width: `calc((100% - 0.5rem) / ${options.length})`,
          transform: `translateX(${direction * selected * 100}%)`,
        }}
      />
      {options.map((option, index) => {
        const isSelected = index === selected;
        return (
          <button
            key={option.value}
            ref={(node) => {
              buttons.current[index] = node;
            }}
            type="button"
            role="radio"
            aria-checked={isSelected}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              'relative z-10 flex h-10 min-w-0 items-center justify-center gap-2 rounded-full px-2 whitespace-nowrap type-label font-semibold transition-colors duration-300 sm:px-4 focus-visible:outline-offset-0',
              isSelected ? 'text-on-surface' : 'text-on-primary hover:bg-on-primary/10',
            )}
          >
            {option.icon && <Icon name={option.icon} size={20} filled={isSelected} className="hidden sm:block" />}
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
