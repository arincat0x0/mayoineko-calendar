import { getSessionUserId } from "@/lib/auth";
import { getDatabase } from "@/lib/db";

type ProfileRow = {
    username: string;
    nickname: string;
};

type ProfileBody = {
    nickname?: unknown;
};

export async function GET() {
    const userId = await getSessionUserId();

    if (!userId) {
        return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    try {
        const sql = getDatabase();
        const users = (await sql`
      SELECT username, nickname
      FROM public.users
      WHERE id = ${userId}
      LIMIT 1
    `) as ProfileRow[];

        if (!users[0]) {
            return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
        }

        return Response.json({ user: users[0] });
    } catch {
        return Response.json({ error: "SERVICE_UNAVAILABLE" }, { status: 503 });
    }
}

export async function PATCH(request: Request) {
    const userId = await getSessionUserId();

    if (!userId) {
        return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    let body: ProfileBody;

    try {
        body = (await request.json()) as ProfileBody;
    } catch {
        return Response.json({ error: "INVALID_NICKNAME" }, { status: 400 });
    }

    const nickname = typeof body.nickname === "string" ? body.nickname.trim() : "";

    if (!nickname || nickname.length > 32 || /[\r\n\t]/.test(nickname)) {
        return Response.json({ error: "INVALID_NICKNAME" }, { status: 400 });
    }

    try {
        const sql = getDatabase();
        const users = (await sql`
      UPDATE public.users
      SET nickname = ${nickname}
      WHERE id = ${userId}
      RETURNING nickname
    `) as Array<{ nickname: string }>;

        if (!users[0]) {
            return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
        }

        return Response.json({ user: users[0] });
    } catch {
        return Response.json({ error: "SERVICE_UNAVAILABLE" }, { status: 503 });
    }
}
