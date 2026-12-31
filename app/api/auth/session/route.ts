import { clearSession, getSessionUserId } from "@/lib/auth";
import { getDatabase } from "@/lib/db";

type UserRow = { id: string; nickname: string };

export async function GET() {
    try {
        const userId = await getSessionUserId();

        if (!userId) {
            return Response.json({ user: null });
        }

        const sql = getDatabase();
        const users =
            (await sql`SELECT id, nickname FROM public.users WHERE id = ${userId} LIMIT 1`) as UserRow[];

        if (!users[0]) {
            await clearSession();
            return Response.json({ user: null });
        }

        return Response.json({ user: users[0] });
    } catch {
        return Response.json({ error: "SERVICE_UNAVAILABLE" }, { status: 503 });
    }
}

export async function DELETE() {
    await clearSession();
    return Response.json({ user: null });
}
