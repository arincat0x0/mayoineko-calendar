import { randomUUID } from "node:crypto";
import { assertSessionConfigured, createSession, hashPin } from "@/lib/auth";
import { getDatabase } from "@/lib/db";

type RegisterBody = {
    username?: unknown;
    nickname?: unknown;
    pin?: unknown;
};

function isUniqueViolation(error: unknown) {
    return typeof error === "object" && error !== null && "code" in error && error.code === "23505";
}

export async function POST(request: Request) {
    let body: RegisterBody;

    try {
        body = (await request.json()) as RegisterBody;
    } catch {
        return Response.json({ error: "INVALID_INPUT" }, { status: 400 });
    }

    const username = typeof body.username === "string" ? body.username.trim() : "";
    const nickname = typeof body.nickname === "string" ? body.nickname.trim() : "";
    const pin = typeof body.pin === "string" ? body.pin : "";

    if (
        !username ||
        username.length > 32 ||
        /[\r\n\t]/.test(username) ||
        !nickname ||
        nickname.length > 32 ||
        /[\r\n\t]/.test(nickname) ||
        !/^\d{4}$/.test(pin)
    ) {
        return Response.json({ error: "INVALID_INPUT" }, { status: 400 });
    }

    try {
        assertSessionConfigured();
        const sql = getDatabase();
        const userId = randomUUID();
        const { salt, hash } = await hashPin(pin);

        await sql`
      INSERT INTO public.users (id, username, nickname, pin_salt, pin_hash)
      VALUES (${userId}, ${username}, ${nickname}, ${salt}, ${hash})
    `;
        await createSession(userId);

        return Response.json({ user: { nickname } }, { status: 201 });
    } catch (error) {
        if (isUniqueViolation(error)) {
            return Response.json({ error: "USERNAME_TAKEN" }, { status: 409 });
        }

        return Response.json({ error: "SERVICE_UNAVAILABLE" }, { status: 503 });
    }
}
