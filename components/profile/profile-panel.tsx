"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useLanguage } from "@/components/i18n/language-provider";

type Profile = {
    username: string;
    nickname: string;
};

type ProfileResponse = {
    user?: Partial<Profile>;
    error?: string;
};

export function ProfilePanel() {
    const { text } = useLanguage();
    const [profile, setProfile] = useState<Profile | null>(null);
    const [nickname, setNickname] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<"signIn" | "load" | "save" | "invalid" | null>(null);
    const [isSaved, setIsSaved] = useState(false);

    useEffect(() => {
        let isCurrent = true;

        async function loadProfile() {
            try {
                const response = await fetch("/api/profile", { cache: "no-store" });

                if (!response.ok) {
                    if (isCurrent) {
                        setError(response.status === 401 ? "signIn" : "load");
                    }
                    return;
                }

                const result = (await response.json()) as ProfileResponse;
                if (isCurrent && result.user?.username && result.user.nickname) {
                    const nextProfile = {
                        username: result.user.username,
                        nickname: result.user.nickname,
                    };
                    setProfile(nextProfile);
                    setNickname(nextProfile.nickname);
                }
            } catch {
                if (isCurrent) {
                    setError("load");
                }
            } finally {
                if (isCurrent) {
                    setIsLoading(false);
                }
            }
        }

        void loadProfile();

        return () => {
            isCurrent = false;
        };
    }, []);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError(null);
        setIsSaved(false);
        setIsSaving(true);

        try {
            const response = await fetch("/api/profile", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ nickname }),
            });

            if (!response.ok) {
                const result = (await response.json()) as ProfileResponse;
                setError(result.error === "INVALID_NICKNAME" ? "invalid" : "save");
                return;
            }

            const result = (await response.json()) as ProfileResponse;
            const nextNickname = result.user?.nickname;

            if (!nextNickname || !profile) {
                setError("save");
                return;
            }

            setProfile({ ...profile, nickname: nextNickname });
            setNickname(nextNickname);
            setIsSaved(true);
            window.dispatchEvent(new Event("mayoineko-session-change"));
        } catch {
            setError("save");
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <section className="profile-card">
            <div className="auth-heading">
                <span className="eyebrow">{text.myInfo}</span>
                <h1>{text.profileTitle}</h1>
                <p>{text.profileDescription}</p>
            </div>
            {isLoading ? <p className="profile-message">{text.loading}</p> : null}
            {error === "signIn" ? (
                <p className="profile-message">
                    {text.profileSignIn} <Link href="/login">{text.signIn}</Link>
                </p>
            ) : null}
            {error === "load" ? (
                <p className="form-error" role="alert">
                    {text.profileLoadError}
                </p>
            ) : null}
            {!isLoading && profile ? (
                <form className="auth-form" onSubmit={handleSubmit}>
                    <label>
                        <span>{text.accountId}</span>
                        <input autoComplete="username" readOnly value={profile.username} />
                    </label>
                    <label>
                        <span>{text.nickname}</span>
                        <input
                            autoComplete="nickname"
                            maxLength={32}
                            required
                            value={nickname}
                            onChange={(event) => setNickname(event.target.value)}
                        />
                    </label>
                    {error === "invalid" ? (
                        <p className="form-error" role="alert">
                            {text.invalidNickname}
                        </p>
                    ) : null}
                    {error === "save" ? (
                        <p className="form-error" role="alert">
                            {text.profileSaveError}
                        </p>
                    ) : null}
                    {isSaved ? <p className="profile-success">{text.profileSaved}</p> : null}
                    <button
                        className="primary-button auth-submit"
                        disabled={isSaving || nickname.trim().length === 0}
                        type="submit"
                    >
                        {isSaving ? text.saving : text.saveChanges}
                    </button>
                </form>
            ) : null}
        </section>
    );
}
