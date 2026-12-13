# RoadSight, interface web

Interface Next.js : page d'accueil publique et espace administrateur de RoadSight.

## Démarrage

```bash
cp .env.example .env.local
corepack enable && pnpm install
pnpm dev          # http://localhost:3000
```

Sans backend, mettre `NEXT_PUBLIC_DATA_SOURCE=mock`. Les données de démonstration sont alors générées localement, sans connexion.

## Scripts

| Commande | Effet |
| --- | --- |
| `pnpm dev` | Serveur de développement. |
| `pnpm typecheck` | Vérification de types (TypeScript strict). |
| `pnpm build` | Build de production, sortie `standalone`. |
| `pnpm start` | Lancement du build. |

## Architecture

| Élément | Rôle |
| --- | --- |
| `app/page.tsx` | Page d'accueil publique (`components/landing`). |
| `app/login` | Connexion administrateur. |
| `app/admin/*` | Tableau de bord, validation, carte, modèle, utilisateurs, exports. |
| `app/api/auth/*` | Connexion et déconnexion : le jeton est stocké en cookie httpOnly. |
| `app/api/proxy/[...path]` | Relais vers l'API, avec liste blanche de chemins. |
| `proxy.ts` | Garde de navigation de l'espace administrateur (Next 16). |
| `lib/data/` | Point d'entrée unique des données : `mock` ou `api`. Les hooks SWR n'appellent que ce service. |
| `lib/i18n/` | Textes français et arabe (RTL). Les deux dictionnaires ont les mêmes clés. |
| `lib/design/palette.ts` | Palette des graphiques et des niveaux de risque. |

## Conventions

- Pas de texte codé en dur : tout passe par `lib/i18n/messages.ts`.
- Les nombres techniques (PK, coordonnées) restent en chiffres latins, dans les deux langues.
- Une cible ou une valeur non mesurée s'affiche « Non mesuré » ou « À mesurer ». Aucune valeur n'est inventée.
