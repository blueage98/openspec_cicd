# TaskFlow Backend

FastAPI + SQLAlchemy. Table creation is handled by `Base.metadata.create_all` on
startup (no Alembic) — acceptable for this MVP's fixed 4-table schema with no
planned schema evolution during Day 2 scope.

## Local dev

```
pip install -r requirements.txt
sh run.sh
```

Defaults to a local SQLite file (`taskflow.db`). Set `DATABASE_URL` to point at
Postgres (e.g. Neon) instead:

```
export DATABASE_URL=postgresql://user:pass@host/dbname
```

## Tests

```
pytest
```
