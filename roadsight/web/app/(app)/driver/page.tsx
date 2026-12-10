import { DriverPanel } from '@/components/DriverPanel';
import { hasConsent } from '@/lib/server';

export const metadata = { title: 'Conduite' };

export default function DriverPage() {
  return <DriverPanel consentGiven={hasConsent()} />;
}
