"use client";

import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";

export type Locale = "en" | "ja";

export type Copy = {
    siteName: string;
    calendarNav: string;
    signIn: string;
    signOut: string;
    createAccount: string;
    myInfo: string;
    footerCredit: string;
    language: string;
    loading: string;
    calendarTitle: string;
    calendarDescription: string;
    previousMonth: string;
    nextMonth: string;
    attendees: string;
    noAttendees: string;
    accountId: string;
    nickname: string;
    profileTitle: string;
    profileDescription: string;
    saveChanges: string;
    profileSaved: string;
    invalidNickname: string;
    profileLoadError: string;
    profileSaveError: string;
    profileSignIn: string;
    allDay: string;
    notYet: string;
    notYetMark: string;
    moreAttendees: (count: number) => string;
    myAvailability: string;
    signInToEdit: string;
    available: string;
    unavailable: string;
    saving: string;
    loadError: string;
    saveError: string;
    auth: {
        registerTitle: string;
        loginTitle: string;
        registerDescription: string;
        loginDescription: string;
        accountId: string;
        nickname: string;
        pin: string;
        pinHint: string;
        pinEntry: string;
        keypad: string;
        clearPin: string;
        deleteLastDigit: string;
        registerSubmit: string;
        loginSubmit: string;
        submitting: string;
        invalidInput: string;
        accountIdTaken: string;
        invalidCredentials: string;
        serviceUnavailable: string;
        noAccount: string;
        haveAccount: string;
    };
};

const copy: Record<Locale, Copy> = {
    en: {
        siteName: "Mayoineko Calendar",
        calendarNav: "Calendar",
        signIn: "Sign in",
        signOut: "Sign out",
        createAccount: "Create account",
        myInfo: "My info",
        footerCredit: "Mayoineko Calendar by Arin",
        language: "Language",
        loading: "Loading…",
        calendarTitle: "Shared availability",
        calendarDescription:
            "Choose a date to see who is available and manage your own time slots.",
        previousMonth: "Previous month",
        nextMonth: "Next month",
        attendees: "Available people",
        noAttendees: "No availability has been added for this date.",
        accountId: "Account ID",
        nickname: "Nickname",
        profileTitle: "My info",
        profileDescription: "Update the name shown on the calendar.",
        saveChanges: "Save changes",
        profileSaved: "Nickname updated.",
        invalidNickname: "Enter a nickname of up to 32 characters.",
        profileLoadError: "Your profile could not be loaded.",
        profileSaveError: "Your nickname could not be updated.",
        profileSignIn: "Sign in to view your profile.",
        allDay: "All day",
        notYet: "Not yet",
        notYetMark: "N",
        moreAttendees: (count) => `+${count} more`,
        myAvailability: "My availability",
        signInToEdit: "Sign in to add or remove your available times.",
        available: "Available",
        unavailable: "Not available",
        saving: "Saving…",
        loadError: "The calendar could not be loaded. Check the database setup and try again.",
        saveError: "Your change could not be saved. Please try again.",
        auth: {
            registerTitle: "Create your account",
            loginTitle: "Welcome back",
            registerDescription:
                "Create an account ID, choose a nickname, and set a four-digit PIN.",
            loginDescription: "Sign in to manage your available time slots.",
            accountId: "Account ID",
            nickname: "Nickname",
            pin: "Four-digit PIN",
            pinHint: "Enter exactly four numbers.",
            pinEntry: "PIN entry",
            keypad: "Randomized numeric keypad",
            clearPin: "Clear PIN",
            deleteLastDigit: "Delete last digit",
            registerSubmit: "Create account",
            loginSubmit: "Sign in",
            submitting: "Please wait…",
            invalidInput: "Enter an account ID, nickname, and exactly four digits.",
            accountIdTaken: "That account ID is already in use.",
            invalidCredentials:
                "The account ID or PIN is incorrect, or sign-in is temporarily locked.",
            serviceUnavailable:
                "The service is unavailable. Check the database and session settings.",
            noAccount: "Need an account?",
            haveAccount: "Already have an account?",
        },
    },
    ja: {
        siteName: "まよいねこカレンダー",
        calendarNav: "カレンダー",
        signIn: "ログイン",
        signOut: "ログアウト",
        createAccount: "アカウント作成",
        myInfo: "マイページ",
        footerCredit: "Mayoineko Calendar by Arin",
        language: "言語",
        loading: "読み込み中…",
        calendarTitle: "共有スケジュール",
        calendarDescription: "日付を選択して参加可能な人を確認し、自分の時間を登録できます。",
        previousMonth: "前の月",
        nextMonth: "次の月",
        attendees: "参加できる人",
        noAttendees: "この日の参加可能な時間はまだ登録されていません。",
        accountId: "アカウントID",
        nickname: "ニックネーム",
        profileTitle: "プロフィール",
        profileDescription: "カレンダーに表示する名前を変更できます。",
        saveChanges: "変更を保存",
        profileSaved: "ニックネームを更新しました。",
        invalidNickname: "ニックネームは32文字以内で入力してください。",
        profileLoadError: "プロフィールを読み込めませんでした。",
        profileSaveError: "ニックネームを更新できませんでした。",
        profileSignIn: "プロフィールを見るにはログインしてください。",
        allDay: "終日",
        notYet: "決まってない",
        notYetMark: "決",
        moreAttendees: (count) => `ほか${count}人`,
        myAvailability: "自分の参加可能時間",
        signInToEdit: "ログインすると参加可能な時間を登録・変更できます。",
        available: "参加可能",
        unavailable: "未登録",
        saving: "保存中…",
        loadError:
            "カレンダーを読み込めませんでした。データベース設定を確認して、もう一度お試しください。",
        saveError: "変更を保存できませんでした。もう一度お試しください。",
        auth: {
            registerTitle: "アカウントを作成",
            loginTitle: "ログイン",
            registerDescription: "アカウントID、ニックネーム、4桁の暗証番号を登録してください。",
            loginDescription: "ログインして参加可能な時間を登録・変更できます。",
            accountId: "アカウントID",
            nickname: "ニックネーム",
            pin: "4桁の暗証番号",
            pinHint: "数字を4桁入力してください。",
            pinEntry: "暗証番号の入力状況",
            keypad: "数字の位置をランダムにしたキーパッド",
            clearPin: "暗証番号を消去",
            deleteLastDigit: "最後の数字を削除",
            registerSubmit: "アカウントを作成",
            loginSubmit: "ログイン",
            submitting: "処理中…",
            invalidInput: "アカウントID、ニックネーム、4桁の数字を入力してください。",
            accountIdTaken: "このアカウントIDはすでに使われています。",
            invalidCredentials:
                "アカウントIDまたは暗証番号が違うか、ログインが一時的に制限されています。",
            serviceUnavailable:
                "サービスを利用できません。データベースとセッション設定を確認してください。",
            noAccount: "アカウントをお持ちでない方：",
            haveAccount: "すでにアカウントをお持ちの方：",
        },
    },
};

type LanguageContextValue = {
    locale: Locale;
    setLocale: (locale: Locale) => void;
    text: Copy;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

function subscribeToLocale(onChange: () => void) {
    window.addEventListener("storage", onChange);
    window.addEventListener("mayoineko-locale-change", onChange);

    return () => {
        window.removeEventListener("storage", onChange);
        window.removeEventListener("mayoineko-locale-change", onChange);
    };
}

function getStoredLocale(): Locale {
    const storedLocale = window.localStorage.getItem("mayoineko-locale");

    if (storedLocale === "en" || storedLocale === "ja") {
        return storedLocale;
    }

    return window.navigator.language.toLowerCase().startsWith("ja") ? "ja" : "en";
}

function getServerLocale(): Locale {
    return "en";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
    const locale = useSyncExternalStore(subscribeToLocale, getStoredLocale, getServerLocale);

    useEffect(() => {
        document.documentElement.lang = locale;
    }, [locale]);

    function setLocale(nextLocale: Locale) {
        window.localStorage.setItem("mayoineko-locale", nextLocale);
        document.documentElement.lang = nextLocale;
        window.dispatchEvent(new Event("mayoineko-locale-change"));
    }

    return (
        <LanguageContext.Provider value={{ locale, setLocale, text: copy[locale] }}>
            {children}
        </LanguageContext.Provider>
    );
}

export function useLanguage() {
    const context = useContext(LanguageContext);

    if (!context) {
        throw new Error("useLanguage must be used inside LanguageProvider.");
    }

    return context;
}
