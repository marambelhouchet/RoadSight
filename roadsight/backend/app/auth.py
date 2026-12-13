import time
import bcrypt
import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from .config import JWT_SECRET
from .db import get_conn

bearer = HTTPBearer()


def hash_pw(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()


def check_pw(pw: str, hashed: str) -> bool:
    return bcrypt.checkpw(pw.encode(), hashed.encode())


def make_token(user_id: int, role: str) -> str:
    return jwt.encode({"sub": str(user_id), "role": role, "exp": int(time.time()) + 86400},
                      JWT_SECRET, algorithm="HS256")


def current_user(cred: HTTPAuthorizationCredentials = Depends(bearer), conn=Depends(get_conn)) -> dict:
    try:
        p = jwt.decode(cred.credentials, JWT_SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(401, "Session expirée, reconnectez-vous.")
    # Le rôle est relu en base : une rétrogradation ou une suppression prend effet immédiatement,
    # sans attendre l'expiration du jeton.
    row = conn.execute("SELECT role FROM users WHERE id=%s", (int(p["sub"]),)).fetchone()
    if not row:
        raise HTTPException(401, "Compte introuvable, reconnectez-vous.")
    return {"id": int(p["sub"]), "role": row["role"]}


def require_role(*roles: str):
    def dep(user: dict = Depends(current_user)) -> dict:
        if user["role"] not in roles:
            raise HTTPException(403, "Droits insuffisants.")
        return user
    return dep
