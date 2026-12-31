import { getSessionUserId } from "@/lib/auth";
import { getCalendarMonth, isValidMonth } from "@/lib/calendar";
import { getDatabase } from "@/lib/db";

type UserRow = { id: string; nickname: string };

export async function GET(request: Request) {
    const month = new URL(request.url).searchParams.get("month") ?? "";

    if (!isValidMonth(month)) {
        return Response.json({ error: "INVALID_MONTH" }, { status: 400 });
    }

    try {
        const [days, userId] = await Promise.all([getCalendarMonth(month), getSessionUserId()]);
        let user: UserRow | null = null;

        if (userId) {
            const sql = getDatabase();
            const users =
                (await sql`SELECT id, nickname FROM public.users WHERE id = ${userId} LIMIT 1`) as UserRow[];
            user = users[0] ?? null;
        }

        return Response.json({ month, days, user });
    } catch {
        return Response.json({ error: "SERVICE_UNAVAILABLE" }, { status: 503 });
    }
}
