'use client';

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from '../ui/icon';
import { SeverityChip } from '../ui/chips';
import { Input } from '@/components/ui/input';
import { useDetectionWindow } from '@/lib/data/hooks';
import { useLocale } from '@/lib/i18n/locale-provider';
import {
  HAZARD_CLASSES,
  ROUTES,
  SEVERITIES,
  type Detection,
  type HazardClass,
  type Route,
  type Severity,
} from '@/lib/types';
import { cn } from '@/lib/utils';

const MAX_RESULTS = 8;

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'type-label rounded-full px-3 py-1 font-semibold transition-colors',
        active ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-highest',
      )}
    >
      {children}
    </button>
  );
}

function toggle<T>(current: T | null, value: T): T | null {
  return current === value ? null : value;
}

export function SearchPalette() {
  const { t, format } = useLocale();
  const router = useRouter();
  const detections = useDetectionWindow();
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [route, setRoute] = useState<Route | null>(null);
  const [classe, setClasse] = useState<HazardClass | null>(null);
  const [severity, setSeverity] = useState<Severity | null>(null);

  const results = useMemo<Detection[]>(() => {
    const needle = query.trim().toLowerCase();
    const hits: Detection[] = [];
    for (const detection of detections.data ?? []) {
      if (route && detection.route !== route) continue;
      if (classe && detection.classe !== classe) continue;
      if (severity && detection.gravite !== severity) continue;
      if (needle) {
        const haystack = `${detection.id} ${detection.route} ${t(`hazard.${detection.classe}`)} ${detection.pk}`.toLowerCase();
        if (!haystack.includes(needle)) continue;
      }
      hits.push(detection);
      if (hits.length === MAX_RESULTS) break;
    }
    return hits;
  }, [detections.data, query, route, classe, severity, t]);

  const activeIndex = Math.min(active, Math.max(results.length - 1, 0));

  useEffect(() => {
    function onGlobalKey(event: globalThis.KeyboardEvent) {
      const editing = event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable="true"]');
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
        return;
      }
      if (event.key === '/' && !editing && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    }
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, []);

  function openResult(detection: Detection) {
    setOpen(false);
    router.push(`/admin/review?q=${encodeURIComponent(detection.id)}`);
  }

  function viewAll() {
    setOpen(false);
    const q = query.trim();
    router.push(q ? `/admin/review?q=${encodeURIComponent(q)}` : '/admin/review');
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setOpen(true);
        setActive(Math.min(activeIndex + 1, Math.max(results.length - 1, 0)));
        break;
      case 'ArrowUp':
        event.preventDefault();
        setActive(Math.max(activeIndex - 1, 0));
        break;
      case 'Enter': {
        event.preventDefault();
        const picked = results[activeIndex];
        if (picked) openResult(picked);
        else viewAll();
        break;
      }
      case 'Escape':
        setOpen(false);
        inputRef.current?.blur();
        break;
    }
  }

  return (
    <div
      ref={rootRef}
      role="search"
      className="relative w-full max-w-xl"
      onBlur={(event) => {
        if (!rootRef.current?.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <div className="relative">
        <Icon
          name="search"
          size={20}
          className="pointer-events-none absolute top-1/2 start-3 -translate-y-1/2 text-primary"
        />
        <Input
          ref={inputRef}
          id="admin-search"
          type="search"
          role="combobox"
          aria-label={t('search.open')}
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && results[activeIndex] ? `${listId}-${activeIndex}` : undefined}
          autoComplete="off"
          value={query}
          placeholder={t('search.placeholder')}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="h-10 rounded-full border-transparent bg-surface-container-high ps-10 pe-12 focus-visible:bg-surface-container"
        />
        <kbd
          aria-hidden="true"
          className="type-label pointer-events-none absolute top-1/2 end-3 hidden -translate-y-1/2 rounded-md border border-outline bg-surface-container px-1.5 text-on-surface-variant md:block"
        >
          /
        </kbd>
      </div>

      {open && (
        <div className="absolute start-0 end-0 top-full z-40 mt-2 flex flex-col gap-3 rounded-2xl border border-outline/60 bg-surface-container-high p-3 shadow-[0_24px_48px_-16px_rgb(0_0_0/0.4)]">
          <div role="group" aria-label={t('search.filters')} className="flex flex-wrap items-center gap-1.5">
            {ROUTES.map((value) => (
              <FilterChip key={value} active={route === value} onClick={() => setRoute(toggle(route, value))}>
                {value}
              </FilterChip>
            ))}
            {SEVERITIES.map((value) => (
              <FilterChip key={value} active={severity === value} onClick={() => setSeverity(toggle(severity, value))}>
                {t(`severity.${value}`)}
              </FilterChip>
            ))}
            <select
              aria-label={t('filter.classe')}
              value={classe ?? ''}
              onChange={(event) => setClasse((event.target.value || null) as HazardClass | null)}
              className="type-label h-8 rounded-full border border-outline bg-surface-container px-3 font-semibold text-on-surface"
            >
              <option value="">{t('filter.all')}</option>
              {HAZARD_CLASSES.map((value) => (
                <option key={value} value={value}>
                  {t(`hazard.${value}`)}
                </option>
              ))}
            </select>
          </div>

          <div
            id={listId}
            role="listbox"
            aria-label={t('search.results')}
            className="flex max-h-80 flex-col gap-1 overflow-y-auto"
          >
            {results.length === 0 && (
              <p className="type-label px-3 py-4 text-on-surface-variant">{t('search.none')}</p>
            )}
            {results.map((detection, index) => (
              <button
                key={detection.id}
                id={`${listId}-${index}`}
                type="button"
                role="option"
                aria-selected={index === activeIndex}
                onMouseDown={(event) => {
                  event.preventDefault();
                  openResult(detection);
                }}
                onMouseEnter={() => setActive(index)}
                className={cn(
                  'flex min-h-12 items-center justify-between gap-3 rounded-xl px-3 py-2 text-start transition-colors',
                  index === activeIndex
                    ? 'bg-primary-container text-on-primary-container'
                    : 'hover:bg-surface-container-highest',
                )}
              >
                <span className="flex min-w-0 flex-col">
                  <span className="type-label font-semibold tabular-nums">{detection.id}</span>
                  <span className="type-label truncate text-on-surface-variant">
                    {`${t(`hazard.${detection.classe}`)} · ${detection.route} · PK ${format.number(detection.pk, 2)}`}
                  </span>
                </span>
                <SeverityChip severity={detection.gravite} />
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="type-label text-on-surface-variant">{t('search.hint')}</p>
            <button
              type="button"
              onMouseDown={(event) => {
                event.preventDefault();
                viewAll();
              }}
              className="type-label font-semibold text-primary underline underline-offset-4"
            >
              {t('search.viewAll')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
