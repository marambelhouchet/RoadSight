import { MapClient } from '@/components/MapClient';
import { getRole } from '@/lib/server';

export const metadata = { title: 'Carte des dangers' };

export default function MapPage() {
  const role = getRole() === 'admin' ? 'admin' : 'conducteur';
  return <MapClient role={role} />;
}
