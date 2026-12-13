import base64, csv, io, json, os, uuid
from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.responses import Response
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from . import schemas
from .auth import check_pw, current_user, hash_pw, make_token, require_role
from .config import CROPS_DIR, DEDUP_RADIUS_M, SEGMENT_SNAP_M
from .db import get_conn, pool
from .services import gravite, recompute_stars


@asynccontextmanager
async def lifespan(_):
    pool.open()
    os.makedirs(CROPS_DIR, exist_ok=True)
    yield
    pool.close()


limiter = Limiter(key_func=get_remote_address, default_limits=["120/minute"])
app = FastAPI(title="RoadSight API", version="2.0", lifespan=lifespan)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)


# ---------- Auth (F12) ----------
@app.post("/auth/register")
@limiter.limit("10/minute")
def register(request: Request, body: schemas.RegisterIn, conn=Depends(get_conn)):
    if conn.execute("SELECT 1 FROM users WHERE email=%s", (body.email,)).fetchone():
        raise HTTPException(409, "Cet e-mail est déjà utilisé.")
    row = conn.execute(
        "INSERT INTO users(nom,email,password_hash) VALUES(%s,%s,%s) RETURNING id, role",
        (body.nom, body.email, hash_pw(body.password))).fetchone()
    return {"token": make_token(row["id"], row["role"]), "role": row["role"]}


@app.post("/auth/login")
@limiter.limit("10/minute")
def login(request: Request, body: schemas.LoginIn, conn=Depends(get_conn)):
    u = conn.execute("SELECT id, role, password_hash FROM users WHERE email=%s", (body.email,)).fetchone()
    if not u or not check_pw(body.password, u["password_hash"]):
        raise HTTPException(401, "E-mail ou mot de passe incorrect.")
    return {"token": make_token(u["id"], u["role"]), "role": u["role"]}


# ---------- Sessions (F10) ----------
@app.post("/sessions")
def start_session(body: schemas.SessionIn, user=Depends(current_user), conn=Depends(get_conn)):
    return conn.execute(
        "INSERT INTO sessions(user_id, appareil, version_modele) VALUES(%s,%s,%s) RETURNING id",
        (user["id"], body.appareil, body.version_modele)).fetchone()


@app.post("/sessions/{sid}/end")
def end_session(sid: int, distance_km: float = 0, user=Depends(current_user), conn=Depends(get_conn)):
    conn.execute("UPDATE sessions SET fin=now(), distance_km=%s WHERE id=%s AND user_id=%s",
                 (distance_km, sid, user["id"]))
    return {"ok": True}


@app.get("/sessions")
def my_sessions(user=Depends(current_user), conn=Depends(get_conn)):
    return conn.execute(
        """SELECT s.id, s.debut, s.fin, s.distance_km, count(d.id) AS nb_detections
           FROM sessions s LEFT JOIN detections d ON d.session_id=s.id
           WHERE s.user_id=%s GROUP BY s.id ORDER BY s.debut DESC LIMIT 100""",
        (user["id"],)).fetchall()


# ---------- Détections (F6, F7, F8) ----------
@app.post("/detections")
def add_detection(body: schemas.DetectionIn, user=Depends(current_user), conn=Depends(get_conn)):
    dup = conn.execute("SELECT id FROM detections WHERE client_id=%s", (body.client_id,)).fetchone()
    if dup:                                   # rejeu hors-ligne : idempotent
        return {"id": dup["id"], "duplicate": True}

    pt = "ST_SetSRID(ST_MakePoint(%s,%s),4326)"
    seg = conn.execute(
        f"""SELECT id FROM segments_100m
            WHERE ST_DWithin(geom::geography, {pt}::geography, %s)
            ORDER BY ST_Distance(geom::geography, {pt}::geography) LIMIT 1""",
        (body.lon, body.lat, SEGMENT_SNAP_M, body.lon, body.lat)).fetchone()
    seg_id = seg["id"] if seg else None

    image_url = None
    if body.image_b64:
        name = f"{uuid.uuid4().hex}.jpg"
        with open(os.path.join(CROPS_DIR, name), "wb") as f:
            f.write(base64.b64decode(body.image_b64))
        image_url = f"/crops/{name}"

    det = conn.execute(
        f"""INSERT INTO detections(session_id, segment_id, classe, confiance, gravite, geom,
              cap, vitesse, horodatage, image_url, client_id)
            VALUES(%s,%s,%s,%s,%s,{pt},%s,%s,%s,%s,%s) RETURNING id""",
        (body.session_id, seg_id, body.classe, body.confiance, gravite(body.classe, body.confiance),
         body.lon, body.lat, body.cap, body.vitesse, body.horodatage, image_url, body.client_id)).fetchone()

    obs = conn.execute(
        f"""SELECT id FROM obstacles WHERE classe=%s
            AND ST_DWithin(geom::geography, {pt}::geography, %s)
            ORDER BY ST_Distance(geom::geography, {pt}::geography) LIMIT 1""",
        (body.classe, body.lon, body.lat, DEDUP_RADIUS_M, body.lon, body.lat)).fetchone()
    if obs:
        conn.execute("UPDATE obstacles SET nb_observations=nb_observations+1, derniere_vue=now() WHERE id=%s",
                     (obs["id"],))
    else:
        conn.execute(
            f"INSERT INTO obstacles(classe, segment_id, geom) VALUES(%s,%s,{pt})",
            (body.classe, seg_id, body.lon, body.lat))
    if seg_id:
        recompute_stars(conn, seg_id)
    return {"id": det["id"], "segment_id": seg_id}


@app.get("/detections")
def list_detections(classe: str | None = None, gravite: str | None = None, statut: str | None = None,
                    date_min: str | None = None, limit: int = 1000,
                    user=Depends(current_user), conn=Depends(get_conn)):
    where, args = ["TRUE"], []
    for col, val in (("classe", classe), ("gravite", gravite), ("statut", statut)):
        if val:
            where.append(f"d.{col}=%s"); args.append(val)
    if date_min:
        where.append("d.horodatage >= %s"); args.append(date_min)
    args.append(min(limit, 5000))
    return conn.execute(
        f"""SELECT d.id, d.classe, d.confiance, d.gravite, d.statut, d.horodatage, d.image_url,
                   ST_Y(d.geom) AS lat, ST_X(d.geom) AS lon, s.route, s.pk_debut AS pk
            FROM detections d LEFT JOIN segments_100m s ON s.id=d.segment_id
            WHERE {' AND '.join(where)} ORDER BY d.horodatage DESC LIMIT %s""", args).fetchall()


@app.patch("/detections/{did}")   # F13
def set_status(did: int, body: schemas.StatutIn, user=Depends(require_role("admin")),
               conn=Depends(get_conn)):
    conn.execute("UPDATE detections SET statut=%s WHERE id=%s", (body.statut, did))
    return {"ok": True}


# ---------- Segments & étoiles (F9, F16) ----------
@app.get("/segments")
def segments(usager: str = "voiture", user=Depends(current_user), conn=Depends(get_conn)):
    if usager not in ("voiture", "moto", "velo", "pieton"):
        raise HTTPException(400, "usager invalide")
    return conn.execute(
        f"""SELECT id, route, pk_debut, pk_fin, etoiles_{usager} AS etoiles,
                   ST_AsGeoJSON(geom)::json AS geometry FROM segments_100m""").fetchall()


# ---------- Exports (F11) ----------
def _export_filters(classe: str | None, date_min: str | None):
    where, args = ["TRUE"], []
    if classe:
        where.append("d.classe=%s"); args.append(classe)
    if date_min:
        where.append("d.horodatage >= %s"); args.append(date_min)
    return " AND ".join(where), args


@app.get("/export/detections.csv")
def export_csv(classe: str | None = None, date_min: str | None = None,
               user=Depends(require_role("admin")), conn=Depends(get_conn)):
    where, args = _export_filters(classe, date_min)
    rows = conn.execute(
        f"""SELECT d.id, d.classe, d.confiance, d.gravite, d.statut, d.horodatage,
                  ST_Y(d.geom) AS lat, ST_X(d.geom) AS lon, s.route, s.pk_debut AS pk, d.segment_id
            FROM detections d LEFT JOIN segments_100m s ON s.id=d.segment_id
            WHERE {where} ORDER BY d.horodatage DESC""", args).fetchall()
    buf = io.StringIO()
    w = csv.DictWriter(buf, fieldnames=list(rows[0].keys()) if rows else ["id"])
    w.writeheader(); w.writerows(rows)
    return Response(buf.getvalue(), media_type="text/csv")


@app.get("/export/obstacles.geojson")
def export_geojson(classe: str | None = None, date_min: str | None = None,
                   user=Depends(require_role("admin")), conn=Depends(get_conn)):
    where, args = ["TRUE"], []
    if classe:
        where.append("classe=%s"); args.append(classe)
    if date_min:
        where.append("derniere_vue >= %s"); args.append(date_min)
    rows = conn.execute(
        f"""SELECT id, classe, nb_observations, segment_id, ST_AsGeoJSON(geom)::json AS g
            FROM obstacles WHERE {' AND '.join(where)}""", args).fetchall()
    feats = [{"type": "Feature", "geometry": r["g"],
              "properties": {k: r[k] for k in ("id", "classe", "nb_observations", "segment_id")}} for r in rows]
    return Response(json.dumps({"type": "FeatureCollection", "features": feats}),
                    media_type="application/geo+json")


# ---------- Profil & espace administrateur ----------
PENDING = "COALESCE(d.statut,'') NOT IN ('valide','rejete')"


@app.get("/me")
def me(user=Depends(current_user), conn=Depends(get_conn)):
    return conn.execute("SELECT id, nom, email, role FROM users WHERE id=%s", (user["id"],)).fetchone()


@app.get("/admin/stats")
def admin_stats(user=Depends(require_role("admin")), conn=Depends(get_conn)):
    return conn.execute(
        f"""SELECT (SELECT count(*) FROM detections) AS detections,
                   (SELECT count(*) FROM detections d WHERE {PENDING}) AS a_valider,
                   (SELECT count(*) FROM detections WHERE statut='valide') AS valides,
                   (SELECT count(*) FROM detections WHERE statut='rejete') AS rejetes,
                   (SELECT count(*) FROM users) AS utilisateurs,
                   (SELECT count(*) FROM sessions) AS sessions,
                   (SELECT coalesce(sum(distance_km),0)::float FROM sessions) AS km""").fetchone()


@app.get("/admin/review")   # F12 : confiance la plus faible d'abord
def admin_review(limit: int = 50, user=Depends(require_role("admin")), conn=Depends(get_conn)):
    return conn.execute(
        f"""SELECT d.id, d.classe, d.confiance, d.gravite, d.statut, d.horodatage, d.image_url,
                   s.route, s.pk_debut AS pk
            FROM detections d LEFT JOIN segments_100m s ON s.id=d.segment_id
            WHERE {PENDING} ORDER BY d.confiance ASC, d.horodatage DESC LIMIT %s""",
        (min(limit, 200),)).fetchall()


@app.get("/admin/users")    # F18
def admin_users(user=Depends(require_role("admin")), conn=Depends(get_conn)):
    return conn.execute("SELECT id, nom, email, role, (id = %s) AS est_moi FROM users ORDER BY id", (user["id"],)).fetchall()


@app.patch("/admin/users/{uid}/role")
def admin_set_role(uid: int, body: schemas.RoleIn, user=Depends(require_role("admin")), conn=Depends(get_conn)):
    if uid == user["id"]:
        raise HTTPException(400, "Vous ne pouvez pas modifier votre propre rôle.")
    if not conn.execute("UPDATE users SET role=%s WHERE id=%s RETURNING id", (body.role, uid)).fetchone():
        raise HTTPException(404, "Utilisateur introuvable.")
    return {"ok": True}


@app.get("/health")
def health():
    return {"status": "ok"}


from fastapi.staticfiles import StaticFiles  # noqa: E402
os.makedirs(CROPS_DIR, exist_ok=True)
app.mount("/crops", StaticFiles(directory=CROPS_DIR), name="crops")