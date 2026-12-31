# Mayoineko Calendar

A shared availability calendar built with Next.js and Neon Postgres. The interface is available in English and Japanese.

## Local setup

1. Install dependencies with `pnpm install`.
2. Copy `.env.example` to `.env.local`.
3. Set `PGUSER`, `PGPASSWORD`, and `PGHOST` to the values from your Neon connection details.
4. Set `SESSION_SECRET` to a random value containing at least 32 bytes.
5. Run the SQL in `db/schema.sql` in the Neon SQL Editor for a new database. For an existing database, run the applicable SQL files in `db/migrations/`.
6. Start the app with `pnpm dev`.

The calendar is publicly readable. Only signed-in users can add or remove their own available time slots. A successful registration signs the user in automatically. Account IDs are used for sign-in; nicknames are shown in the calendar and can be changed from My info.

The app builds a `postgresql://` connection string for the `neondb` database and enables channel binding and SSL.
