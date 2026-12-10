# RoadSight : interface web (Next.js)

Nouvelle interface de RoadSight, construite à partir du cahier des charges et de la maquette v0.
Elle remplace progressivement les pages HTML de `../frontend/` ; ces dernières restent en place
tant que la capture vidéo et le modèle ONNX ne sont pas intégrés ici.

## Démarrage rapide (mode démo, sans backend)

```bash
cd web
cp .env.example .env.local
npm install
npm run dev            # http://localhost:3000
```

Comptes de démonstration (mode `mock`) : `conducteur@roadsight.tn` ou `admin@roadsight.tn`,
mot de passe `demo1234`.

## Connexion au backend réel

1. Lancer le backend (`docker compose up api`, port 8000).
2. Dans `.env.local` : `NEXT_PUBLIC_DATA_MODE=api` et `API_INTERNAL_URL=http://localhost:8000`.
3. Relancer le serveur (la variable `NEXT_PUBLIC_*` est figée au build).

Avec Docker, `docker compose up --build web-next` lance l'interface en mode `api` sur
http://localhost:3000 (`API_INTERNAL_URL=http://api:8000`).

## Architecture

| Élément | Rôle |
|---|---|
| `app/(public)` | Accueil (constats de Médenine), connexion, inscription, confidentialité |
| `app/(app)` | Espace connecté : conduite, historique, carte, réglages, espace admin |
| `app/(live)` | Session en direct, plein écran et sans navigation |
| `app/api/auth/*` | Connexion, inscription, déconnexion : le JWT est stocké en cookie httpOnly |
| `app/api/proxy/[...path]` | Relais vers l'API, avec liste blanche de chemins |
| `app/api/prefs` | Langue, thème, son, consentement (cookies, jamais localStorage) |
| `middleware.ts` | Redirections selon la présence du jeton et le rôle |
| `lib/data.ts` | Point d'entrée unique des données : mock ou API |
| `lib/mock.ts` | Données de démonstration déterministes (Médenine, 400 détections, 280 segments) |
| `lib/dict.ts` | Textes FR et AR (les deux dictionnaires doivent avoir les mêmes clés) |
| `components/` | Composants UI, carte, fiche de détail, session en direct, tableaux de bord |

## Rôles

- `conducteur` : conduite, historique, carte en lecture.
- `admin` : tableau de bord, validation, utilisateurs, exports, et accès à la conduite.

L'API (`require_role`) reste l'autorité. Le middleware ne fait que la navigation.

## Limites connues

- **Pas de détection réelle ici.** L'écran de session affiche une maquette (cadres et compteurs
  simulés). Le modèle ONNX et la caméra restent dans `../frontend/detect.html`.
  Intégrer le détecteur demande ONNX Runtime Web dans un Web Worker et l'envoi vers `POST /detections`.
- **Fonctions absentes de l'API actuelle**, affichées comme « non disponible » plutôt que simulées :
  correction de la classe (PATCH ne gère que `statut`), motif de rejet, signalement d'erreur,
  exports des segments et des contre-mesures, filtres sur les exports complets, répartition
  1-2 / 3+ étoiles par session, étoiles par segment côté tableau de bord.
- **Étoiles** : l'interface affiche l'échelle iRAP v3.02 (cahier des charges, §3.4) comme repère,
  mais le backend calcule un barème provisoire (`backend/app/services.py`). Les deux doivent être
  alignés avant toute diffusion.
- **Textes arabes** : traduction à relire par un locuteur natif.
- **Coordonnées de démonstration** : tracés et positions illustratifs, non relevés.
- **Polices** : IBM Plex est chargée depuis Google Fonts (accès internet requis).

## Vérifications

```bash
npm run typecheck      # TypeScript strict
npm run build          # build de production
```

Tests de bout en bout (Python + Playwright, serveur déjà lancé sur `RS_BASE`) :

```bash
pip install playwright && python -m playwright install chromium
RS_BASE=http://localhost:3000 python tests/e2e_smoke.py
```

Ce test couvre : connexion, avertissement et consentement, session en direct, carte, tableau de bord,
validation au clavier, rôle verrouillé sur son propre compte, et arabe RTL.
