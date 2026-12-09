from typing import Literal, Optional
from pydantic import BaseModel, EmailStr, Field

Classe = Literal["nid_de_poule", "fissure", "debris", "ralentisseur", "obstacle_lateral", "glissiere"]
Role = Literal["conducteur", "admin"]


class RegisterIn(BaseModel):
    nom: str
    email: EmailStr
    password: str = Field(min_length=8)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class SessionIn(BaseModel):
    appareil: str = ""
    version_modele: str = ""


class DetectionIn(BaseModel):
    session_id: int
    classe: Classe
    confiance: float = Field(ge=0, le=1)
    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)
    cap: Optional[float] = None
    vitesse: Optional[float] = None
    horodatage: str
    image_b64: Optional[str] = None   # image recadrée, déjà floutée côté client
    client_id: str                    # idempotence (mode hors-ligne)


class StatutIn(BaseModel):
    statut: Literal["valide", "rejete"]


class RoleIn(BaseModel):
    role: Role