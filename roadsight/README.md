# RoadSight

> Détection des dangers routiers par la caméra d'un smartphone fixé au pare-brise.
> Projet de sécurité routière et développement durable (ODD 3, 9, 11), gouvernorat de Médenine, Tunisie.

RoadSight transforme chaque véhicule équipé d'un smartphone en capteur mobile. Les dangers (nids-de-poule,
fissures, obstacles, glissières, aménagements pour usagers vulnérables) sont détectés, géolocalisés, rattachés
à un segment de 100 m (méthode ViDA) et notés par étoiles inspirées d'iRAP. Les gestionnaires de voirie
visualisent les risques sur une carte, valident les détections et priorisent les travaux.

> **Nom provisoire.** « RoadSight » peut changer avant la diffusion publique.

---

## Sommaire

- [Contexte](#contexte)
- [Fonctionnalités](#fonctionnalités)
- [Architecture](#architecture)
- [Structure du dépôt](#structure-du-dépôt)
- [Prérequis](#prérequis)
- [Démarrage rapide](#démarrage-rapide)
- [Configuration](#configuration)
- [Rôles](#rôles)
- [Tests](#tests)
- [Limites connues](#limites-connues)
- [Feuille de route](#feuille-de-route)
- [Contribuer](#contribuer)
- [Sources et crédits](#sources-et-crédits)

---

## Contexte

L'étude iRAP réalisée par l'ONSR et le PNUD à Médenine (septembre 2022) couvre 56,9 km de routes
(RN1, RN19, RL941). Elle montre que la vitesse, l'absence de séparation des sens et l'absence
d'aménagements pour les usagers vulnérables sont les principaux facteurs de risque.

Le codage manuel iRAP est précis mais lourd et ponctuel. RoadSight automatise une partie de ce codage
et assure une surveillance continue à faible coût. Le projet complète l'approche iRAP sans la remplacer :
les résultats orientent les décisions des gestionnaires de voirie et doivent être vérifiés sur site.

## Fonctionnalités

| Domaine | Fonctionnalité | Statut |
|---|---|---|
| Capture | Session de conduite, caméra arrière, GPS, écran maintenu actif | Prototype (page HTML) et interface Next.js |
| Détection | Détection des dangers par modèle YOLO exporté en ONNX | Prototype HTML (modèle à fournir) ; intégration Next.js en attente |
| Géolocalisation | Position, cap, vitesse, segment de 100 m | Disponible côté API |
| Dédoublonnage | Un même danger ne crée qu'un point | Disponible côté API |
| Carte | Carte interactive, filtres, étoiles par segment | Disponible (Leaflet) |
| Validation | Validation ou rejet des détections par le gestionnaire | Disponible |
| Notation | Classification par étoiles 1 à 5 par usager | Barème provisoire |
| Exports | CSV des détections, GeoJSON des obstacles | Disponible |
| Comptes | Connexion, inscription, rôles | Disponible |
| Hors ligne | File locale IndexedDB, synchronisation | Prototype HTML |
| Langues | Français et arabe (RTL) | Interface Next.js |

## Architecture

```
┌──────────────────────┐        ┌────────────────────┐        ┌──────────────┐
│  Navigateur          │        │  API FastAPI       │        │ PostgreSQL + │
│  - Prototype HTML    │  HTTP  │  auth, sessions,   │  SQL   │ PostGIS      │
│  - Next.js (web/)    │───────▶│  détections,       │───────▶│ (Neon en     │
│  - Modèle ONNX       │        │  exports, rôles    │        │  production) │
└──────────────────────┘        └────────────────────┘        └──────────────┘
```

- **Détection :** l'inférence se fait dans le navigateur (ONNX Runtime Web) pour respecter le temps réel.
- **Serveur :** réception des détections, calcul des indicateurs et des étoiles, authentification, exports.
- **Interface Next.js :** un proxy serveur relaie les appels vers l'API. Le jeton JWT reste dans un cookie
  httpOnly et n'est jamais exposé au navigateur.

## Structure du dépôt

```
RoadSight-main/
└── roadsight/
    ├── backend/          API FastAPI (auth, sessions, détections, exports) et tests
    ├── frontend/         Prototype HTML/JS (capture, carte, administration)
    ├── web/              Interface Next.js (accueil, conduite, carte, admin, FR/AR)
    ├── training/         Préparation RDD2022, entraînement YOLO, export ONNX
    ├── docker-compose.yml
    ├── nginx.conf
    └── README.md         Documentation technique détaillée du prototype
```

Documentation détaillée :
- `roadsight/README.md` : prototype, structure et exigences couvertes.
- `roadsight/web/README.md` : interface Next.js, modes de données, limites.

## Prérequis

- **Docker Desktop** (avec WSL 2 sous Windows) pour lancer l'ensemble.
- **Node.js 22** et npm, pour l'interface Next.js seule.
- **Python 3.12** pour le backend, les scripts d'import et l'entraînement.
- Une base **PostgreSQL 16 avec PostGIS** (locale via Docker, ou hébergée comme Neon).
- Pour la caméra et le GPS : une connexion **HTTPS** ou `localhost`.

## Démarrage rapide

### 1. Interface Next.js en mode démo (sans backend)

```bash
cd roadsight/web
cp .env.example .env.local     # Windows : copy .env.example .env.local
npm install
npm run dev
```

Ouvrir http://localhost:3000. Comptes de démonstration :

| Rôle | E-mail | Mot de passe |
|---|---|---|
| Conducteur | `conducteur@roadsight.tn` | `demo1234` |
| Gestionnaire | `admin@roadsight.tn` | `demo1234` |

### 2. Stack complète avec Docker

```bash
cd roadsight
cp .env.example .env           # puis remplir les secrets (voir Configuration)
docker compose up --build
```

| Service | Adresse | Rôle |
|---|---|---|
| `api` | http://localhost:8000 | API FastAPI (documentation : `/docs`) |
| `web` | http://localhost:8090 | Prototype HTML |
| `web-next` | http://localhost:3000 | Interface Next.js (mode `api`) |

Lancer uniquement l'interface Next.js : `docker compose up --build web-next`.

### 3. Premier administrateur

Les rôles s'attribuent par la base ou depuis l'espace administrateur. Pour promouvoir le premier compte :

```sql
UPDATE users SET role = 'admin' WHERE email = 'votre.email@exemple.com';
```

Ensuite, les autres rôles se gèrent dans l'espace administrateur (onglet Utilisateurs).

### 4. Importer les segments de 100 m

```bash
python backend/import_segments.py RN1 trace.csv
```

## Configuration

### Racine (`roadsight/.env`, pour l'API)

| Variable | Rôle | Exemple |
|---|---|---|
| `DATABASE_URL` | Connexion PostgreSQL | `postgresql://user:motdepasse@host:5432/base?sslmode=require` |
| `JWT_SECRET` | Clé de signature des jetons (à générer, 64 caractères hexadécimaux) | — |
| `CROPS_DIR` | Dossier des images recadrées | `/data/crops` |

### Interface Next.js (`roadsight/web/.env.local`)

| Variable | Rôle | Valeur |
|---|---|---|
| `NEXT_PUBLIC_DATA_MODE` | `mock` (démo) ou `api` (backend réel). Figé au build. | `mock` |
| `API_INTERNAL_URL` | URL du backend, côté serveur uniquement | `http://localhost:8000` |
| `COOKIE_SECURE` | `true` derrière HTTPS | `false` |

> **Ne jamais committer les fichiers `.env` ou `.env.local`.** Ils contiennent des secrets.
> Vérifier qu'ils figurent dans `.gitignore` avant chaque commit.

## Rôles

| Rôle | Accès |
|---|---|
| `conducteur` | Démarrer une session, son historique et ses statistiques, carte en lecture |
| `admin` | Tableau de bord, validation des détections, gestion des rôles, exports, et accès à la conduite |

La protection réelle est assurée par l'API (`require_role`). Le middleware de l'interface ne sert qu'à la navigation.

## Tests

```bash
# Backend
cd roadsight/backend
pip install -r requirements.txt
pytest

# Interface Next.js : vérification de types et build
cd roadsight/web
npm run typecheck
npm run build

# Tests de bout en bout (serveur Next.js lancé sur le port 3000)
pip install playwright && python -m playwright install chromium
RS_BASE=http://localhost:3000 python tests/e2e_smoke.py
```

## Limites connues

- **Détection IA :** le modèle ONNX n'est pas fourni dans le dépôt. L'écran de session de l'interface Next.js
  utilise un détecteur de démonstration ; le modèle se branche via `lib/vision.ts`.
- **Schéma de base :** `db/init.sql`, référencé dans la documentation, n'est pas présent dans le dépôt.
  Il doit être fourni avant une installation neuve.
- **Barème d'étoiles :** le backend utilise un barème provisoire. L'échelle iRAP v3.02 du cahier des charges
  reste une référence à aligner. Les étoiles sont une estimation indicative, non une certification iRAP.
- **Fonctions absentes de l'API :** correction de la classe, motif de rejet, exports des segments et des
  contre-mesures, répartition 1-2 / 3+ étoiles par session.
- **Floutage des visages et plaques :** exigé par le cahier des charges, à implémenter avant envoi.
- **Traduction arabe :** à relire par un locuteur natif.
- **Données de démonstration :** tracés et positions illustratifs, non relevés géodésiques.

## Feuille de route

- Intégrer le modèle YOLO ONNX dans l'interface Next.js (Web Worker, ONNX Runtime Web).
- Implémenter le floutage des visages et des plaques sur l'appareil.
- Aligner le barème d'étoiles sur iRAP v3.02 (et v3.10 pour les nouveaux calculs).
- Ajouter les exports manquants et le motif de rejet.
- Mode hors ligne complet pour l'interface Next.js.
- Validation sur trois téléphones et trajets terrain de 10 km minimum (cahier des charges, §8).
- Vérifier la licence AGPL d'Ultralytics avant toute diffusion publique.

## Contribuer

1. Créer une branche depuis `main` : `git checkout -b feature/nom-de-la-fonctionnalite`.
2. Committer avec un message clair (format conventionnel recommandé : `feat(web): ...`, `fix(api): ...`).
3. Vérifier `npm run typecheck`, `npm run build` et `pytest` avant d'ouvrir une demande de fusion.
4. Ne jamais committer de secrets, de modèles volumineux ni de données personnelles.

## Sources et crédits

- Rapport d'étude : inspection de sécurité des routes de Médenine, ONSR, enquête de septembre 2022.
- iRAP : spécifications et guides (Coding Manual v5.3, Star Rating and Investment Plan Manual, modèle v3.02 et annonce v3.10).
- UNITAR : *Management Practices for Safer Roads* toolkit.
- OMS : *Global status report on road safety 2023* ; cibles mondiales 3 et 4 du Plan mondial 2021-2030.
- RDD2022 : Road Damage Dataset, base de départ de l'entraînement.
- Projet réalisé dans le cadre du projet RSE, ISAMM × ONSR, groupe 4.
