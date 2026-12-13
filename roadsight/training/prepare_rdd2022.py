"""Convertit les labels RDD2022 (D00,D10,D20,D40) vers les classes RoadSight.
Usage : python prepare_rdd2022.py <dossier_labels_in> <dossier_labels_out>"""
import pathlib, sys

MAP = {0: 1, 1: 1, 2: 1, 3: 0}   # ordre RDD2022 : D00,D10,D20,D40 -> fissure, fissure, fissure, nid_de_poule

src, dst = map(pathlib.Path, sys.argv[1:3])
dst.mkdir(parents=True, exist_ok=True)
for f in src.glob("*.txt"):
    out = []
    for line in f.read_text().splitlines():
        c, *rest = line.split()
        if int(c) in MAP:
            out.append(" ".join([str(MAP[int(c)]), *rest]))
    (dst / f.name).write_text("\n".join(out))
