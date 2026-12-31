"use client";

import { useEffect, useMemo, useState } from "react";
import { useLanguage } from "@/components/i18n/language-provider";
import {
    ALL_DAY,
    NOT_YET,
    TIME_SLOTS,
    type AvailabilitySelection,
    type CalendarDay,
    type TimeSlot,
} from "@/lib/calendar-types";

type CalendarResponse = {
    days: CalendarDay[];
    user: { id: string; nickname: string } | null;
};

function formatMonthValue(date: Date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function formatDateValue(year: number, monthIndex: number, day: number) {
    return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function formatTime(time: TimeSlot) {
    const hours = Math.floor(time / 100);
    const minutes = time % 100;
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function CalendarView() {
    const { locale, text } = useLanguage();
    const [month, setMonth] = useState<string | null>(null);
    const [days, setDays] = useState<CalendarDay[]>([]);
    const [userId, setUserId] = useState<string | null>(null);
    const [selectedDate, setSelectedDate] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [savingSelection, setSavingSelection] = useState<AvailabilitySelection | null>(null);
    const [saveError, setSaveError] = useState(false);
    const [refreshVersion, setRefreshVersion] = useState(0);

    useEffect(() => {
        const timer = window.setTimeout(() => setMonth(formatMonthValue(new Date())), 0);

        return () => window.clearTimeout(timer);
    }, []);

    useEffect(() => {
        if (!month) {
            return;
        }

        const controller = new AbortController();

        fetch(`/api/calendar?month=${encodeURIComponent(month)}`, {
            cache: "no-store",
            signal: controller.signal,
        })
            .then(async (response) => {
                if (!response.ok) {
                    throw new Error("Calendar request failed.");
                }

                return (await response.json()) as CalendarResponse;
            })
            .then((result) => {
                setDays(result.days);
                setUserId(result.user?.id ?? null);
            })
            .catch((error: unknown) => {
                if (error instanceof DOMException && error.name === "AbortError") {
                    return;
                }

                setLoadError(true);
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            });

        return () => controller.abort();
    }, [month, refreshVersion]);

    const [year = 0, monthNumber = 1] = month?.split("-").map(Number) ?? [];
    const monthIndex = monthNumber - 1;
    const daysInMonth = month ? new Date(year, monthIndex + 1, 0).getDate() : 0;
    const firstWeekday = month ? new Date(year, monthIndex, 1).getDay() : 0;
    const monthLabel = month
        ? new Intl.DateTimeFormat(locale === "ja" ? "ja-JP" : "en-US", {
              month: "long",
              year: "numeric",
          }).format(new Date(year, monthIndex, 1, 12))
        : text.loading;
    const weekdayLabels = useMemo(() => {
        const formatter = new Intl.DateTimeFormat(locale === "ja" ? "ja-JP" : "en-US", {
            weekday: "short",
            timeZone: "UTC",
        });

        return Array.from({ length: 7 }, (_, index) =>
            formatter.format(new Date(Date.UTC(2023, 0, 1 + index))),
        );
    }, [locale]);
    const dayByDate = useMemo(() => new Map(days.map((day) => [day.date, day])), [days]);
    const selectedDateValue = selectedDate ?? (month ? `${month}-01` : null);
    const selectedDay = selectedDateValue ? dayByDate.get(selectedDateValue) : undefined;
    const ownAttendee = selectedDay?.attendees.find((attendee) => attendee.userId === userId);
    const ownTimes = ownAttendee?.times ?? [];
    const ownAllDay = TIME_SLOTS.every((time) => ownTimes.includes(time));
    const ownNotYet = ownAttendee?.notYet ?? false;
    const dayCells = [
        ...Array.from({ length: firstWeekday }, (_, index) => ({
            key: `empty-${index}`,
            date: null,
        })),
        ...Array.from({ length: daysInMonth }, (_, index) => ({
            key: `day-${index + 1}`,
            date: formatDateValue(year, monthIndex, index + 1),
        })),
    ];

    function moveMonth(amount: number) {
        if (!month) {
            return;
        }

        const nextMonth = formatMonthValue(new Date(year, monthIndex + amount, 1));
        setIsLoading(true);
        setLoadError(false);
        setSelectedDate(`${nextMonth}-01`);
        setMonth(nextMonth);
    }

    function isSelected(selection: AvailabilitySelection) {
        if (selection === ALL_DAY) {
            return ownAllDay;
        }

        if (selection === NOT_YET) {
            return ownNotYet;
        }

        return ownTimes.includes(selection);
    }

    async function toggleAvailability(selection: AvailabilitySelection) {
        if (!userId || !selectedDateValue) {
            return;
        }

        setSavingSelection(selection);
        setSaveError(false);

        try {
            const response = await fetch("/api/availability", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    date: selectedDateValue,
                    time: selection,
                    available: !isSelected(selection),
                }),
            });

            if (!response.ok) {
                throw new Error("Availability request failed.");
            }

            setIsLoading(true);
            setRefreshVersion((version) => version + 1);
        } catch {
            setSaveError(true);
        } finally {
            setSavingSelection(null);
        }
    }

    return (
        <div className="calendar-page">
            <section className="calendar-intro">
                <span className="eyebrow">{text.siteName}</span>
                <h1>{text.calendarTitle}</h1>
                <p>{text.calendarDescription}</p>
            </section>
            <div className="calendar-layout">
                <section className="calendar-card" aria-label={text.calendarTitle}>
                    <div className="calendar-toolbar">
                        <button
                            className="icon-button"
                            type="button"
                            aria-label={text.previousMonth}
                            onClick={() => moveMonth(-1)}
                        >
                            ‹
                        </button>
                        <h2>{monthLabel}</h2>
                        <button
                            className="icon-button"
                            type="button"
                            aria-label={text.nextMonth}
                            onClick={() => moveMonth(1)}
                        >
                            ›
                        </button>
                    </div>
                    {loadError ? (
                        <p className="inline-error" role="alert">
                            {text.loadError}
                        </p>
                    ) : null}
                    <div className="calendar-grid" aria-label={monthLabel}>
                        {weekdayLabels.map((label) => (
                            <div className="weekday-label" key={label}>
                                {label}
                            </div>
                        ))}
                        {dayCells.map(({ key, date }) => {
                            if (!date) {
                                return <div className="calendar-empty" key={key} />;
                            }

                            const day = dayByDate.get(date);
                            const dayNumber = Number(date.slice(-2));
                            const isSelected = date === selectedDateValue;
                            const visibleAttendees = day?.attendees.slice(0, 2) ?? [];
                            const hiddenAttendeeCount = Math.max(
                                (day?.attendees.length ?? 0) - visibleAttendees.length,
                                0,
                            );
                            const attendeeCount = day?.attendees.length ?? 0;

                            return (
                                <button
                                    className={`calendar-day${isSelected ? " is-selected" : ""}${attendeeCount ? " has-attendees" : ""}`}
                                    type="button"
                                    aria-current={isSelected ? "date" : undefined}
                                    aria-label={`${date}, ${attendeeCount} ${text.attendees.toLowerCase()}`}
                                    key={key}
                                    onClick={() => setSelectedDate(date)}
                                >
                                    <span className="day-number">{dayNumber}</span>
                                    {visibleAttendees.length ? (
                                        <span className="day-attendee-badges">
                                            {visibleAttendees.map((attendee) => (
                                                <span
                                                    className={`day-attendee-badge${attendee.userId === userId ? " is-own" : ""}${attendee.notYet ? " is-unconfirmed" : ""}`}
                                                    key={attendee.userId}
                                                    title={
                                                        attendee.notYet
                                                            ? `${attendee.nickname} · ${text.notYet}`
                                                            : attendee.nickname
                                                    }
                                                >
                                                    <span className="day-attendee-name">
                                                        {attendee.nickname}
                                                    </span>
                                                    {attendee.notYet ? (
                                                        <span className="day-attendee-status">
                                                            {text.notYetMark}
                                                        </span>
                                                    ) : null}
                                                </span>
                                            ))}
                                            {hiddenAttendeeCount ? (
                                                <span className="day-attendee-more">
                                                    {text.moreAttendees(hiddenAttendeeCount)}
                                                </span>
                                            ) : null}
                                        </span>
                                    ) : null}
                                </button>
                            );
                        })}
                    </div>
                    {isLoading ? <p className="calendar-loading">{text.loading}</p> : null}
                </section>

                <aside className="day-card">
                    <div className="day-card-heading">
                        <span className="eyebrow">{text.attendees}</span>
                        <h2>
                            {selectedDateValue
                                ? new Intl.DateTimeFormat(locale === "ja" ? "ja-JP" : "en-US", {
                                      year: "numeric",
                                      month: "long",
                                      day: "numeric",
                                  }).format(new Date(`${selectedDateValue}T12:00:00`))
                                : text.loading}
                        </h2>
                    </div>
                    {!isLoading &&
                    !loadError &&
                    (!selectedDay || selectedDay.attendees.length === 0) ? (
                        <p className="empty-state">{text.noAttendees}</p>
                    ) : null}
                    {selectedDay?.attendees.length ? (
                        <ul className="attendee-list">
                            {selectedDay.attendees.map((attendee) => (
                                <li className="attendee-item" key={attendee.userId}>
                                    <div className="attendee-heading">
                                        <span className="attendee-name">{attendee.nickname}</span>
                                        {attendee.notYet ? (
                                            <span className="not-yet-badge">{text.notYet}</span>
                                        ) : null}
                                    </div>
                                    {attendee.times.length ? (
                                        <span className="time-chip-list">
                                            {attendee.times.map((time) => (
                                                <span className="time-chip" key={time}>
                                                    {formatTime(time)}
                                                </span>
                                            ))}
                                        </span>
                                    ) : null}
                                </li>
                            ))}
                        </ul>
                    ) : null}
                    <div className="availability-editor">
                        <h3>{text.myAvailability}</h3>
                        {userId ? (
                            <div className="availability-options">
                                <button
                                    className={`availability-option${ownAllDay ? " is-available" : ""}`}
                                    type="button"
                                    aria-pressed={ownAllDay}
                                    aria-label={`${text.allDay} ${ownAllDay ? text.available : text.unavailable}`}
                                    disabled={savingSelection !== null || isLoading}
                                    onClick={() => toggleAvailability(ALL_DAY)}
                                >
                                    <span>{text.allDay}</span>
                                    <span>
                                        {savingSelection === ALL_DAY
                                            ? text.saving
                                            : ownAllDay
                                              ? text.available
                                              : "＋"}
                                    </span>
                                </button>
                                {TIME_SLOTS.map((time) => {
                                    const isAvailable = ownTimes.includes(time);
                                    const isSaving = savingSelection === time;

                                    return (
                                        <button
                                            className={`availability-option${isAvailable ? " is-available" : ""}`}
                                            type="button"
                                            aria-pressed={isAvailable}
                                            aria-label={`${formatTime(time)} ${isAvailable ? text.available : text.unavailable}`}
                                            disabled={savingSelection !== null || isLoading}
                                            key={time}
                                            onClick={() => toggleAvailability(time)}
                                        >
                                            <span>{formatTime(time)}</span>
                                            <span>
                                                {isSaving
                                                    ? text.saving
                                                    : isAvailable
                                                      ? text.available
                                                      : "＋"}
                                            </span>
                                        </button>
                                    );
                                })}
                                <button
                                    className={`availability-option is-not-yet-option${ownNotYet ? " is-unconfirmed" : ""}`}
                                    type="button"
                                    aria-pressed={ownNotYet}
                                    aria-label={`${text.notYet} ${ownNotYet ? text.available : text.unavailable}`}
                                    disabled={savingSelection !== null || isLoading}
                                    onClick={() => toggleAvailability(NOT_YET)}
                                >
                                    <span>{text.notYet}</span>
                                    <span>
                                        {savingSelection === NOT_YET
                                            ? text.saving
                                            : ownNotYet
                                              ? text.available
                                              : "＋"}
                                    </span>
                                </button>
                            </div>
                        ) : (
                            <p className="sign-in-hint">{text.signInToEdit}</p>
                        )}
                        {saveError ? (
                            <p className="inline-error" role="alert">
                                {text.saveError}
                            </p>
                        ) : null}
                    </div>
                </aside>
            </div>
        </div>
    );
}
