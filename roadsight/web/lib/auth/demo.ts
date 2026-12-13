/** Comptes de démonstration : utilisés seulement hors mode « api ». Aucun identifiant réel ici. */
export const DEMO_ACCOUNTS: Record<string, { role: 'admin' | 'conducteur'; nom: string }> = {
  'admin@roadsight.tn': { role: 'admin', nom: 'Gestionnaire démo' },
  'conducteur@roadsight.tn': { role: 'conducteur', nom: 'Conducteur démo' },
};
export const DEMO_PASSWORD = 'demo1234';
export const isDemoMode = () => process.env.NEXT_PUBLIC_DATA_SOURCE !== 'api';
