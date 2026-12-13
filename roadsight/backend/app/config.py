import os

DATABASE_URL = os.environ["DATABASE_URL"]
JWT_SECRET = os.environ["JWT_SECRET"]
CROPS_DIR = os.environ.get("CROPS_DIR", "/data/crops")
DEDUP_RADIUS_M = 15      # F8 : rayon de dédoublonnage
SEGMENT_SNAP_M = 50      # distance max de rattachement à un segment 100 m
