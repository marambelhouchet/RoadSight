import { AppShell } from '@/components/Chrome';
import { getRole, getTheme } from '@/lib/server';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const role = getRole() === 'admin' ? 'admin' : 'conducteur';
  return <AppShell role={role} theme={getTheme()}>{children}</AppShell>;
}
