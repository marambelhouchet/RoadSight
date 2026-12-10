import { LiveSession } from '@/components/LiveSession';
import { getSoundOn } from '@/lib/server';

export const metadata = { title: 'Session en direct' };

/** Hors coque : écran plein, sombre, contrôles minimaux pendant la conduite. */
export default function LivePage({ params }: { params: { id: string } }) {
  const id = Number(params.id);
  if (!Number.isFinite(id)) return null;
  return <LiveSession id={id} soundOn={getSoundOn()} />;
}
