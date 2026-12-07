from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool
from .config import DATABASE_URL

# Neon (serverless) ferme les connexions inactives. Le pool doit donc tester
# une connexion avant de la prêter et la renouveler régulièrement.
pool = ConnectionPool(
    DATABASE_URL,
    kwargs={
        "row_factory": dict_row,
        "keepalives": 1,
        "keepalives_idle": 30,
        "keepalives_interval": 10,
        "keepalives_count": 3,
    },
    min_size=1,
    max_size=10,
    max_idle=60,          # ferme les connexions inutilisées après 60 s
    max_lifetime=300,     # renouvelle toute connexion après 5 min
    check=ConnectionPool.check_connection,   # teste la connexion avant usage
    open=False,
)


def get_conn():
    with pool.connection() as conn:
        yield conn