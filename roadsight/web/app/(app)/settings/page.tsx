import { SettingsPanel } from '@/components/SettingsPanel';
import { getSoundOn, getTheme } from '@/lib/server';

export const metadata = { title: 'Réglages' };

export default function SettingsPage() {
  return <SettingsPanel theme={getTheme()} soundOn={getSoundOn()} />;
}
