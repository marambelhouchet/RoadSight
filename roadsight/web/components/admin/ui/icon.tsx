import { cn } from '@/lib/utils';

type IconProps = {
  name: string;
  filled?: boolean;
  size?: 16 | 20 | 24;
  className?: string;
};

/** Material Symbols Rounded. Decorative by default; pair with visible text or an aria-label. */
export function Icon({ name, filled = false, size = 20, className }: IconProps) {
  return (
    <span
      aria-hidden="true"
      className={cn('material-symbols-rounded inline-block shrink-0 select-none leading-none', className)}
      style={{
        fontSize: size,
        fontVariationSettings: `'FILL' ${filled ? 1 : 0}, 'wght' 400, 'GRAD' 0, 'opsz' ${size}`,
      }}
    >
      {name}
    </span>
  );
}
