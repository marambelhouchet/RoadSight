<<<<<<< HEAD
# RoadSight

Plateforme de détection des dangers routiers pour la direction régionale de l'équipement de Médenine (RN1, RN19, RL941). Elle regroupe l'API de collecte et de données, la base géographique, et l'espace administrateur du gestionnaire de voirie.

Projet de sécurité routière, ODD 3, 9 et 11. Le nom « RoadSight » est provisoire.

## Contenu du dépôt

| Dossier | Rôle |
| --- | --- |
| `backend/` | API FastAPI : authentification, sessions, détections, segments, rôles, exports CSV et GeoJSON. Tests unitaires. |
| `web/` | Interface Next.js : page d'accueil publique et espace administrateur (tableau de bord, validation, carte, modèle, utilisateurs, exports). |
| `training/` | Préparation du jeu RDD2022, entraînement YOLO, export ONNX. |
| `docker-compose.yml` | Lancement de l'API et de l'interface. |

## Démarrage avec Docker

Prérequis : Docker Desktop (WSL 2 sous Windows), et une base PostgreSQL 16 avec PostGIS, par exemple hébergée (Neon).

```bash
cd roadsight
cp .env.example .env            # renseigner DATABASE_URL et JWT_SECRET (voir Configuration)
docker compose up --build
```

- Interface administrateur et accueil : http://localhost:3000
- Documentation interactive de l'API : http://localhost:8000/docs

Premier administrateur : l'interface ne propose pas d'inscription. Créer le compte par `POST /auth/register` (documentation sur http://localhost:8000/docs), puis lui attribuer le rôle :

```sql
UPDATE users SET role = 'admin' WHERE email = 'votre.email@exemple.com';
```

## Démarrage sans Docker

```bash
# API
cd backend
python -m venv .venv && source .venv/bin/activate     # Windows : .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# Interface
cd web
cp .env.example .env.local
corepack enable && pnpm install
pnpm dev                                              # http://localhost:3000
```

Pour travailler sans backend, mettre `NEXT_PUBLIC_DATA_SOURCE=mock` dans `web/.env.local`. Les données sont alors générées localement.

## Configuration

**Racine (`roadsight/.env`, pour l'API)**

| Variable | Rôle |
| --- | --- |
| `DATABASE_URL` | Connexion PostgreSQL, avec `sslmode=require` pour un hébergement distant. |
| `JWT_SECRET` | Clé de signature des jetons. Générer 64 caractères hexadécimaux aléatoires. |
| `CROPS_DIR` | Dossier des vignettes recadrées (`/data/crops` dans Docker). |

**Interface (`web/.env.local`)**

| Variable | Rôle |
| --- | --- |
| `NEXT_PUBLIC_DATA_SOURCE` | `api` ou `mock`. Figée au build. |
| `NEXT_PUBLIC_API_BASE_URL` | `/api/proxy` : les appels passent par le serveur Next, qui ajoute le jeton. |
| `API_INTERNAL_URL` | Adresse du backend vue depuis le serveur Next. |
| `COOKIE_SECURE` | `true` derrière HTTPS. |
| `NEXT_PUBLIC_MODEL_VERSION`, `NEXT_PUBLIC_MODEL_VALIDATED_AT` | Métadonnées du modèle. Vides, la page affiche « Non mesuré ». |

Ne jamais committer les fichiers `.env` ou `.env.local`. Ils contiennent des secrets.

## Rôles et sécurité

| Rôle | Accès |
| --- | --- |
| `conducteur` | Aucun accès à l'espace administrateur. |
| `admin` | Tableau de bord, validation des détections, carte, modèle, utilisateurs, exports. |

- Le jeton JWT est stocké dans un cookie httpOnly. Le navigateur ne le lit jamais.
- Le serveur Next relaie les requêtes vers l'API uniquement pour une liste blanche de chemins.
- Le rôle est relu en base à chaque requête : une rétrogradation prend effet immédiatement.
- Un administrateur ne peut pas modifier son propre rôle (HTTP 400).
- Les exports sont filtrables (classe, date) et pseudonymisés.

## API

| Méthode et chemin | Usage |
| --- | --- |
| `POST /auth/login`, `POST /auth/register` | Authentification. |
| `GET /me` | Profil courant. |
| `POST /sessions`, `POST /sessions/{id}/end`, `GET /sessions` | Sessions de conduite. |
| `POST /detections`, `GET /detections` | Dépôt et consultation des détections. Le PK est exposé. |
| `PATCH /detections/{id}` | Validation ou rejet (administrateur). |
| `GET /segments?usager=` | Étoiles par segment et par usager. |
| `GET /admin/stats`, `GET /admin/review`, `GET /admin/users` | Tableau de bord, file de validation, utilisateurs (avec `est_moi`). |
| `PATCH /admin/users/{id}/role` | Changement de rôle (administrateur). |
| `GET /export/detections.csv`, `GET /export/obstacles.geojson` | Exports, filtres `classe` et `date_min`. |

## Tests

```bash
# Backend
cd backend && pytest

# Interface : vérification de types et build
cd web && pnpm typecheck && pnpm build

# Tests de bout en bout (API et interface lancées, comptes de test créés)
cd web && python -m pip install playwright && python -m playwright install chromium
RS_BASE=http://localhost:3000 python tests/e2e_admin.py
```

## Limites connues

- **Détection et application conducteur.** Le modèle ONNX, la capture caméra et l'application conducteur ne sont pas dans ce dépôt. L'interface actuelle est l'espace administrateur et la page d'accueil. La capture doit être reconstruite sur ce socle.
- **Schéma de base.** Le fichier `db/init.sql` cité dans la documentation n'est pas livré. Le schéma doit être fourni par l'équipe qui administre la base.
- **Barème d'étoiles.** Le backend utilise un barème provisoire. Les seuils iRAP v3.02 du cahier des charges restent à aligner. Les étoiles sont une estimation indicative, non une certification iRAP.
- **Critères du modèle.** La page Modèle affiche « À mesurer » tant qu'aucune mesure n'est enregistrée. Une cible n'est jamais présentée comme un résultat.
- **Floutage** des visages et plaques : exigé par le cahier, à implémenter côté capture.
- **Polices.** Next.js charge IBM Plex et Plus Jakarta Sans depuis Google Fonts au build : un accès internet est nécessaire.
- **Traduction arabe** : à relire par un locuteur natif.

## Sources

Rapport d'étude de l'inspection de sécurité des routes de Médenine (ONSR et PNUD, 2022). Spécifications iRAP (Coding Manual v5.3, Star Rating and Investment Plan Manual). Toolkit UNITAR *Management Practices for Safer Roads*. OMS, *Global status report on road safety 2023*. Road Damage Dataset (RDD2022).
=======
# RoadSight (nom provisoire)

Détection d'obstacles routiers par la caméra du téléphone (cahier des charges v2.0).

## Démarrage
5. Promouvoir le premier admin : `UPDATE users SET role='admin' WHERE email='...';` — ensuite, les rôles se gèrent dans l'espace admin (onglet Utilisateurs).
1. `cp .env.example .env` et changer les secrets.
2. Placer le modèle entraîné dans `frontend/models/roadsight.onnx`.
3. `docker compose up --build` → interface sur http://localhost:8080
   (la caméra et le GPS exigent HTTPS : mettre un reverse proxy TLS ou utiliser un tunnel en test).
4. Importer les segments 100 m : `python backend/import_segments.py RN1 trace.csv`.
5. Promouvoir un admin : `UPDATE users SET role='admin' WHERE email='...';`
6. Tests : `cd backend && pytest`

## Structure
| Fichier | Rôle | Exigences |
|---|---|---|
| `db/init.sql` | Schéma PostgreSQL/PostGIS | §5.3 |
| `backend/app/main.py` | API FastAPI (auth, sessions, détections, dédoublonnage, exports) | F6–F13, F16 |
| `backend/app/services.py` | Gravité et étoiles (barème provisoire) | F16 |
| `backend/import_segments.py` | Découpage ViDA 100 m | F6, F9 |
| `frontend/detect.html`, `js/detect.js`, `js/model.js` | Capture, inférence ONNX, GPS, alertes, Wake Lock | F1–F6, F15 |
| `frontend/js/queue.js` | File hors-ligne IndexedDB | F14 |
| `frontend/map.html`, `js/map.js` | Carte Leaflet, filtres, validation | F9, F13 |
| `training/` | Préparation RDD2022, entraînement, export ONNX | §5.2 |

## Reste à faire (non couvert par ce squelette)
- Floutage visages/plaques côté client avant envoi (exigence vie privée) : à ajouter dans `cropOf()`.
- Rapports LLM (F17), statistiques par session (F10 côté UI), export via l'UI (F11), rôle équipe data.
- Barème d'étoiles iRAP réel (les poids de `services.py` sont des placeholders).
- Suivi multi-images (tracking) plus fin que le filtre distance/temps actuel.
- Annotation et collecte d'images tunisiennes ; validation sur 3 téléphones.
- Vérifier la licence AGPL d'Ultralytics.
## Espaces par rôle
| Rôle | Page d'accueil après connexion | Contenu |
|---|---|---|
| `conducteur` | `user.html` | Démarrer une session, statistiques et historique personnels, carte en lecture. |
| `admin` | `admin.html` | Indicateurs, détections à valider (confiance croissante), gestion des rôles, exports CSV/GeoJSON. Il peut aussi rouler (`user.html`). |

Le rôle `data` est fusionné dans `admin`. La protection réelle est faite par l'API (`require_role`).
>>>>>>> backup-local
