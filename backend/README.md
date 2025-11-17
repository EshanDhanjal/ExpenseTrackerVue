Backend (Express + Postgres)
============================

Quick start
-----------

1) Install deps

   ```sh
   npm install
   ```

2) Create environment file

   Copy `.env.example` to `.env` and fill:

   - `DATABASE_URL` (Neon/Postgres connection string with `sslmode=require`)
   - `JWT_SECRET` (any long random string)

3) Create tables (first-time only)

   Run `schema.sql` against your database:

   ```sql
   -- psql example
   \i schema.sql
   ```

4) Start dev server

   ```sh
   npx ts-node server.ts
   # or from the repo root
   npm run dev:backend
   ```

Notes
-----

- The API listens on `http://localhost:5000` by default.
- CORS is enabled for local development.
- Tables required: `users` and `expenses` (see `schema.sql`).
- Do not commit `.env` (already ignored by `.gitignore`).
