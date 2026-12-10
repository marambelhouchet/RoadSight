import { tServer } from '@/lib/i18n-server';
import { getLang } from '@/lib/server';

export default function Privacy() {
  const t = tServer(getLang());
  return (
    <article className="mx-auto grid max-w-2xl gap-5 px-4 py-12">
      <h1 className="text-3xl font-semibold">{t('privacyTitle')}</h1>
      <p>{t('privacyP1')}</p>
      <p>{t('privacyP2')}</p>
      <p>{t('privacyP3')}</p>
      <p className="text-muted">{t('privacyP4')}</p>
    </article>
  );
}
