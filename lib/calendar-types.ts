export const TIME_SLOTS = [2100, 2130, 2200, 2230] as const;
export const NOT_YET = 1000 as const;
export const ALL_DAY = "ALL_DAY" as const;

export type TimeSlot = (typeof TIME_SLOTS)[number];
export type AvailabilitySelection = TimeSlot | typeof NOT_YET | typeof ALL_DAY;

export type CalendarAttendee = {
    userId: string;
    nickname: string;
    times: TimeSlot[];
    notYet: boolean;
};

export type CalendarDay = {
    date: string;
    attendees: CalendarAttendee[];
};
