import { getSessionUserId } from "@/lib/auth";
import { isAvailabilitySelection, isValidCalendarDate, setAvailability } from "@/lib/calendar";

type AvailabilityBody = {
    date?: unknown;
    time?: unknown;
    available?: unknown;
};

export async function POST(request: Request) {
    const userId = await getSessionUserId();

    if (!userId) {
        return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    let body: AvailabilityBody;

    try {
        body = (await request.json()) as AvailabilityBody;
    } catch {
        return Response.json({ error: "INVALID_INPUT" }, { status: 400 });
    }

    if (
        typeof body.date !== "string" ||
        !isValidCalendarDate(body.date) ||
        !isAvailabilitySelection(body.time) ||
        typeof body.available !== "boolean"
    ) {
        return Response.json({ error: "INVALID_INPUT" }, { status: 400 });
    }

    try {
        await setAvailability(userId, body.date, body.time, body.available);
        return Response.json({ ok: true });
    } catch (error) {
        return Response.json({ error: "SERVICE_UNAVAILABLE" }, { status: 503 });
    }
}
