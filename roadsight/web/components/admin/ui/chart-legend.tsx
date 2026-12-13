import { Icon } from './icon';
import { cn } from '@/lib/utils';

export type LegendItem = {
  label: string;
  color: string;
  value?: string;
  icon?: string;
};

/** Colour is never the only cue: every legend entry carries a text label, and optionally a glyph. */
export function ChartLegend({ items, className }: { items: LegendItem[]; className?: string }) {
  return (
    <ul className={cn('flex flex-wrap gap-x-5 gap-y-2', className)}>
      {items.map((item) => (
        <li key={item.label} className="type-label flex items-center gap-2">
          <span aria-hidden="true" className="size-3 shrink-0 rounded-sm" style={{ backgroundColor: item.color }} />
          {item.icon && <Icon name={item.icon} filled size={16} className="text-on-surface-variant" />}
          <span>{item.label}</span>
          {item.value && <span className="font-semibold tabular-nums">{item.value}</span>}
        </li>
      ))}
    </ul>
  );
}
