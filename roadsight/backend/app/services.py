"""Logique métier : étoiles iRAP simplifiées, gravité."""

# Poids par classe et par usager (à calibrer avec les barèmes iRAP réels).
POIDS = {
    "nid_de_poule":     {"voiture": 3, "moto": 5, "velo": 5, "pieton": 1},
    "fissure":          {"voiture": 1, "moto": 2, "velo": 2, "pieton": 0},
    "debris":           {"voiture": 2, "moto": 4, "velo": 4, "pieton": 1},
    "ralentisseur":     {"voiture": 1, "moto": 3, "velo": 3, "pieton": 0},
    "obstacle_lateral": {"voiture": 4, "moto": 5, "velo": 4, "pieton": 3},
    "glissiere":        {"voiture": 3, "moto": 5, "velo": 2, "pieton": 1},
}


def gravite(classe: str, confiance: float) -> str:
    base = max(POIDS[classe].values()) * confiance
    return "elevee" if base >= 4 else "moyenne" if base >= 2 else "faible"


def etoiles(score: float) -> int:
    """Score de risque pondéré par 100 m -> 5 (sûr) à 1 (dangereux). Seuils provisoires."""
    for seuil, n in ((2, 5), (5, 4), (10, 3), (20, 2)):
        if score < seuil:
            return n
    return 1


def recompute_stars(conn, segment_id: int) -> None:
    rows = conn.execute(
        "SELECT classe, nb_observations FROM obstacles WHERE segment_id=%s", (segment_id,)
    ).fetchall()
    res = {}
    for usager in ("voiture", "moto", "velo", "pieton"):
        score = sum(POIDS[r["classe"]][usager] * min(r["nb_observations"], 3) for r in rows)
        res[usager] = etoiles(score)
    conn.execute(
        "UPDATE segments_100m SET etoiles_voiture=%s, etoiles_moto=%s, etoiles_velo=%s, etoiles_pieton=%s WHERE id=%s",
        (res["voiture"], res["moto"], res["velo"], res["pieton"], segment_id),
    )
