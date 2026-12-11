# The Heirloom Verse Storefront

The jewellery website and its Node.js API gateway, with PostgreSQL-backed accounts, sessions, reviews and checkout records.

## Recommended: run the full local demo

From the repository root, with Docker Desktop running in Linux-container mode:

```bash
docker compose up --build -d --wait --wait-timeout 300
```

Open http://localhost:3000. Compose creates a local PostgreSQL database and its application tables automatically; no Supabase account or manual secrets file is required. The image installs the locked `pg` dependency and includes `postgres-db.mjs`.

To stop while retaining local database data:

```bash
docker compose down
```

See the [root README](../README.md#database-and-local-data) for persistence, troubleshooting and reset instructions.

## Node development

Node.js 22.13 or later and npm are required. The current server always needs PostgreSQL, including when serving the catalogue. With `DATABASE_URL` and `DB_PASSWORD` set for a reachable development database containing the [app schema](../database/001_app_schema.sql):

```bash
cd storefront
npm ci
npm start
```

Local checkout uses the Java services; the full Compose stack is the simplest setup. The bundled database has no host port by default, so running Node on the host requires a separately reachable database or a deliberate local Compose override. Keep database credentials server-side and out of Git.

## Checks

From the repository root:

```bash
npm --prefix storefront run check
docker compose exec -T storefront npm run smoke
```

`check` validates JavaScript syntax. `smoke` requires a healthy integrated stack at http://localhost:3000 (override with `SMOKE_BASE_URL`) and exercises account, review and checkout behaviour with fictional data. It leaves a demo account and order in the development database.

## Deployment modes

The hosted Vercel demo defaults to PostgreSQL-backed simulated orders. Local integrated mode uses the Java services and ActiveMQ. Both use fictional products and payments; never enter real personal or payment details. For architecture and limitations, see the [root README](../README.md).

