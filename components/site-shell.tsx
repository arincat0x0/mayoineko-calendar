"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useLanguage } from "@/components/i18n/language-provider";

type UserResponse = {
    user: { id: string; nickname: string } | null;
};

export function SiteShell({ children }: { children: ReactNode }) {
    const { locale, setLocale, text } = useLanguage();
    const [nickname, setNickname] = useState<string | null>(null);
    const [isSigningOut, setIsSigningOut] = useState(false);

    useEffect(() => {
        let isCurrent = true;

        async function loadSession() {
            try {
                const response = await fetch("/api/auth/session", { cache: "no-store" });
                if (!response.ok) {
                    return;
                }

                const result = (await response.json()) as UserResponse;
                if (isCurrent) {
                    setNickname(result.user?.nickname ?? null);
                }
            } catch {
                if (isCurrent) {
                    setNickname(null);
                }
            }
        }

        void loadSession();
        window.addEventListener("mayoineko-session-change", loadSession);

        return () => {
            isCurrent = false;
            window.removeEventListener("mayoineko-session-change", loadSession);
        };
    }, []);

    async function handleSignOut() {
        setIsSigningOut(true);

        try {
            const response = await fetch("/api/auth/session", { method: "DELETE" });
            if (response.ok) {
                window.location.reload();
            }
        } finally {
            setIsSigningOut(false);
        }
    }

    return (
        <div className="site-frame">
            <header className="site-header">
                <Link className="brand" href="/" aria-label={text.siteName}>
                    <span className="brand-mark" aria-hidden="true">
                        ま
                    </span>
                    <span>{text.siteName}</span>
                </Link>
                <nav className="site-nav" aria-label={text.calendarNav}>
                    <Link href="/">{text.calendarNav}</Link>
                    {nickname ? (
                        <>
                            <Link href="/profile">{text.myInfo}</Link>
                            <span className="nav-user">{nickname}</span>
                            <button
                                className="nav-button"
                                onClick={handleSignOut}
                                disabled={isSigningOut}
                            >
                                {isSigningOut ? text.loading : text.signOut}
                            </button>
                        </>
                    ) : (
                        <>
                            <Link href="/login">{text.signIn}</Link>
                            <Link className="nav-cta" href="/register">
                                {text.createAccount}
                            </Link>
                        </>
                    )}
                    <button
                        className="language-button"
                        type="button"
                        aria-label={text.language}
                        onClick={() => setLocale(locale === "en" ? "ja" : "en")}
                    >
                        {locale === "en" ? "日本語" : "English"}
                    </button>
                </nav>
            </header>
            <main className="site-main">{children}</main>
            <footer className="site-footer">{text.footerCredit}</footer>
        </div>
    );
}
