import { redirect } from 'next/navigation';
import { getRole } from '@/lib/server';

/** Défense en profondeur : le middleware redirige déjà, l'API refuse de toute façon. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  if (getRole() !== 'admin') redirect('/driver?forbidden=1');
  return children;
}
