import { neon } from "@neondatabase/serverless";

let cachedDatabase: ReturnType<typeof neon> | undefined;

export function getDatabase() {
    const username = process.env.PGUSER;
    const password = process.env.PGPASSWORD;
    const host = process.env.PGHOST;

    if (!username || !password || !host) {
        throw new Error("PGUSER, PGPASSWORD, and PGHOST must be configured.");
    }

    const connectionString = `postgresql://${encodeURIComponent(username)}:${encodeURIComponent(password)}@${host}/neondb?channel_binding=require&sslmode=require`;
    cachedDatabase ??= neon(connectionString);
    return cachedDatabase;
}
