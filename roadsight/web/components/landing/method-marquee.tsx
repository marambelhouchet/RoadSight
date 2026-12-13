'use client';

import { Icon } from '@/components/admin/ui/icon';
import { useLocale } from '@/lib/i18n/locale-provider';
import { landingCopy } from '@/lib/landing-copy';

export function MethodMarquee() {
  const { locale } = useLocale();
  const copy = landingCopy(locale).method;
  const loop = [...copy.items, ...copy.items];

  return (
    <section aria-label={copy.label} className="border-y border-outline bg-surface-container-low py-6">
      <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 md:px-6">
        <p className="hidden shrink-0 text-sm font-medium text-on-surface-variant md:block">{copy.label}</p>
        <div className="relative flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]">
          <ul className="sr-only">
            {copy.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <div aria-hidden="true" className="animate-rs-marquee flex w-max gap-10">
            {loop.map((item, index) => (
              <span key={`${item}-${index}`} className="flex items-center gap-2 whitespace-nowrap text-base font-semibold text-on-surface-variant">
                <Icon name="verified" size={20} className="text-primary" />
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
