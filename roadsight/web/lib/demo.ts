/** Comptes de démonstration (mode mock uniquement). Aucun identifiant réel ici. */
export const DEMO_ACCOUNTS: Record<string, { role: 'conducteur' | 'admin'; nom: string }> = {
  'conducteur@roadsight.tn': { role: 'conducteur', nom: 'Conducteur démo' },
  'admin@roadsight.tn': { role: 'admin', nom: 'Gestionnaire démo' },
};
export const DEMO_PASSWORD = 'demo1234';
export const isDemoMode = () => process.env.NEXT_PUBLIC_DATA_MODE !== 'api';
