"""Découpe une route (CSV lat,lon ordonné) en segments de 100 m et les insère (ViDA).
Usage : python import_segments.py RN1 trace.csv   (DATABASE_URL requis)"""
import csv, math, os, sys
import psycopg

route, path = sys.argv[1:3]
pts = [(float(r[0]), float(r[1])) for r in csv.reader(open(path)) if r]

def dist(a, b):
    R = 6371000; la1, la2 = map(math.radians, (a[0], b[0]))
    dl = math.radians(b[1] - a[1]); dp = la2 - la1
    h = math.sin(dp / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))

segments, cur, acc, km = [], [pts[0]], 0.0, 0.0
for a, b in zip(pts, pts[1:]):
    acc += dist(a, b); cur.append(b)
    if acc >= 100:
        segments.append((km, km + acc / 1000, cur)); km += acc / 1000; cur, acc = [b], 0.0
if len(cur) > 1:
    segments.append((km, km + acc / 1000, cur))

with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
    for k0, k1, line in segments:
        wkt = "LINESTRING(" + ",".join(f"{lon} {lat}" for lat, lon in line) + ")"
        conn.execute("INSERT INTO segments_100m(route,pk_debut,pk_fin,geom) VALUES(%s,%s,%s,ST_GeomFromText(%s,4326))",
                     (route, k0, k1, wkt))
print(len(segments), "segments insérés")
