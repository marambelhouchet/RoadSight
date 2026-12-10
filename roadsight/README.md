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


## Interface Next.js (nouvelle)
Le dossier `web/` contient la nouvelle interface (Next.js, FR/AR, conception v0).
Mode démo sans backend, ou mode `api` branché sur ce backend. Voir `web/README.md`.
Lancement avec Docker : `docker compose up --build web-next` puis http://localhost:3000.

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