from app.services import etoiles, gravite


def test_etoiles_bornes():
    assert etoiles(0) == 5
    assert etoiles(3) == 4
    assert etoiles(50) == 1


def test_gravite():
    assert gravite("nid_de_poule", 0.9) == "elevee"
    assert gravite("fissure", 0.5) == "faible"
