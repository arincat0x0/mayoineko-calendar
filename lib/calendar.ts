import { randomUUID } from "node:crypto";
import {
    ALL_DAY,
    NOT_YET,
    TIME_SLOTS,
    type AvailabilitySelection,
    type CalendarAttendee,
    type CalendarDay,
    type TimeSlot,
} from "@/lib/calendar-types";
import { getDatabase } from "@/lib/db";

export { TIME_SLOTS } from "@/lib/calendar-types";
export { ALL_DAY, NOT_YET } from "@/lib/calendar-types";
export type {
    AvailabilitySelection,
    CalendarAttendee,
    CalendarDay,
    TimeSlot,
} from "@/lib/calendar-types";

type CalendarRow = {
    date: string;
    time: number;
    user_id: string;
    nickname: string;
};

export function isValidMonth(value: string) {
    return /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && Number(value.slice(0, 4)) > 0;
}

export function isValidCalendarDate(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const [year, month, day] = value.split("-").map(Number);

    if (year < 1) {
        return false;
    }

    const date = new Date(Date.UTC(year, month - 1, day));

    return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
    );
}

export function isTimeSlot(value: unknown): value is TimeSlot {
    return typeof value === "number" && TIME_SLOTS.some((slot) => slot === value);
}

export function isAvailabilitySelection(value: unknown): value is AvailabilitySelection {
    return value === ALL_DAY || value === NOT_YET || isTimeSlot(value);
}

export async function getCalendarMonth(month: string): Promise<CalendarDay[]> {
    const sql = getDatabase();
    const monthStart = `${month}-01`;
    const rows = (await sql`
    SELECT
      TO_CHAR(t.date, 'YYYY-MM-DD') AS date,
      t.time,
      u.id AS user_id,
      u.nickname
    FROM public.timetables AS t
    INNER JOIN public.users AS u ON u.id = t.user_id
    WHERE t.date >= ${monthStart}::date
      AND t.date < (${monthStart}::date + INTERVAL '1 month')
    ORDER BY t.date ASC, u.nickname ASC, t.time ASC
  `) as CalendarRow[];

    const days = new Map<string, Map<string, CalendarAttendee>>();

    for (const row of rows) {
        const attendees = days.get(row.date) ?? new Map<string, CalendarAttendee>();
        const attendee = attendees.get(row.user_id) ?? {
            userId: row.user_id,
            nickname: row.nickname,
            times: [],
            notYet: false,
        };

        if (row.time === NOT_YET) {
            attendee.notYet = true;
        } else if (isTimeSlot(row.time)) {
            attendee.times.push(row.time);
        }

        attendees.set(row.user_id, attendee);
        days.set(row.date, attendees);
    }

    return [...days.entries()].map(([date, attendees]) => ({
        date,
        attendees: [...attendees.values()],
    }));
}

export async function setAvailability(
    userId: string,
    date: string,
    selection: AvailabilitySelection,
    available: boolean,
) {
    const sql = getDatabase();

    if (selection === ALL_DAY) {
        if (available) {
            const ids = TIME_SLOTS.map(() => randomUUID());

            await sql`
        INSERT INTO public.timetables (id, user_id, date, time)
        VALUES
          (${ids[0]}, ${userId}, ${date}::date, 2100),
          (${ids[1]}, ${userId}, ${date}::date, 2130),
          (${ids[2]}, ${userId}, ${date}::date, 2200),
          (${ids[3]}, ${userId}, ${date}::date, 2230)
        ON CONFLICT (user_id, date, time) DO NOTHING
      `;
            return;
        }

        await sql`
      DELETE FROM public.timetables
      WHERE user_id = ${userId} AND date = ${date}::date AND time IN (2100, 2130, 2200, 2230)
    `;
        return;
    }

    if (available) {
        await sql`
      INSERT INTO public.timetables (id, user_id, date, time)
      VALUES (${randomUUID()}, ${userId}, ${date}::date, ${selection})
      ON CONFLICT (user_id, date, time) DO NOTHING
    `;
        return;
    }

    await sql`
    DELETE FROM public.timetables
    WHERE user_id = ${userId} AND date = ${date}::date AND time = ${selection}
  `;
}
