import { assertSessionConfigured, createSession, verifyPin } from "@/lib/auth";
import { getDatabase } from "@/lib/db";

type LoginBody = {
    username?: unknown;
    pin?: unknown;
};

type UserCredential = {
    id: string;
    username: string;
    pin_salt: string;
    pin_hash: string;
    locked_until: string | Date | null;
};

export async function POST(request: Request) {
    let body: LoginBody;

    try {
        body = (await request.json()) as LoginBody;
    } catch {
        return Response.json({ error: "INVALID_INPUT" }, { status: 400 });
    }

    const username = typeof body.username === "string" ? body.username.trim() : "";
    const pin = typeof body.pin === "string" ? body.pin : "";

    if (!username || !/^\d{4}$/.test(pin)) {
        return Response.json({ error: "INVALID_INPUT" }, { status: 400 });
    }

    try {
        assertSessionConfigured();
        const sql = getDatabase();
        const users = (await sql`
      SELECT id, username, pin_salt, pin_hash, locked_until
      FROM public.users
      WHERE username = ${username}
      LIMIT 1
    `) as UserCredential[];
        const user = users[0];

        if (!user) {
            return Response.json({ error: "INVALID_CREDENTIALS" }, { status: 401 });
        }

        if (user.locked_until && new Date(String(user.locked_until)).getTime() > Date.now()) {
            return Response.json({ error: "INVALID_CREDENTIALS" }, { status: 401 });
        }

        const isValidPin = await verifyPin(pin, user.pin_salt, user.pin_hash);

        if (!isValidPin) {
            await sql`
        UPDATE public.users
        SET
          failed_login_count = failed_login_count + 1,
          locked_until = CASE
            WHEN failed_login_count + 1 >= 5 THEN NOW() + INTERVAL '15 minutes'
            ELSE locked_until
          END
        WHERE id = ${user.id}
      `;
            return Response.json({ error: "INVALID_CREDENTIALS" }, { status: 401 });
        }

        await sql`
      UPDATE public.users
      SET failed_login_count = 0, locked_until = NULL
      WHERE id = ${user.id}
    `;
        await createSession(user.id);

        return Response.json({ user: { username: user.username } });
    } catch {
        return Response.json({ error: "SERVICE_UNAVAILABLE" }, { status: 503 });
    }
}
