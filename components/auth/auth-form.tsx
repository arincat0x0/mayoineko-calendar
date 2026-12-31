"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLanguage } from "@/components/i18n/language-provider";
import type { KeypadKey } from "@/components/auth/keypad-types";

type AuthFormProps = {
    mode: "login" | "register";
    initialKeypad: KeypadKey[];
};

type AuthResponse = {
    error?: string;
};

function shuffleKeypad(keys: KeypadKey[]) {
    const shuffled = keys.filter((key) => key.kind === "digit");

    for (let index = shuffled.length - 1; index > 0; index -= 1) {
        const randomValue = new Uint32Array(1);
        window.crypto.getRandomValues(randomValue);
        const swapIndex = randomValue[0] % (index + 1);
        [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
    }

    const backspace = keys.find(
        (key): key is Extract<KeypadKey, { kind: "backspace" }> => key.kind === "backspace",
    );
    const clear = keys.find(
        (key): key is Extract<KeypadKey, { kind: "clear" }> => key.kind === "clear",
    );

    if (shuffled.length !== 10 || !backspace || !clear) {
        return keys;
    }

    return [...shuffled.slice(0, 9), backspace, shuffled[9], clear];
}

export function AuthForm({ mode, initialKeypad }: AuthFormProps) {
    const router = useRouter();
    const { locale, text } = useLanguage();
    const copy = text.auth;
    const [username, setUsername] = useState("");
    const [nickname, setNickname] = useState("");
    const [pin, setPin] = useState("");
    const [keypad, setKeypad] = useState(initialKeypad);
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const isRegistering = mode === "register";

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        setIsSubmitting(true);

        try {
            const response = await fetch(`/api/auth/${mode}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, ...(isRegistering ? { nickname } : {}), pin }),
            });

            if (!response.ok) {
                const result = (await response.json()) as AuthResponse;
                const message =
                    result.error === "USERNAME_TAKEN"
                        ? copy.accountIdTaken
                        : result.error === "INVALID_CREDENTIALS"
                          ? copy.invalidCredentials
                          : result.error === "INVALID_INPUT"
                            ? copy.invalidInput
                            : copy.serviceUnavailable;
                setError(message);
                setPin("");
                setKeypad((current) => shuffleKeypad(current));
                return;
            }

            window.dispatchEvent(new Event("mayoineko-session-change"));
            router.push("/");
        } catch {
            setError(copy.serviceUnavailable);
        } finally {
            setIsSubmitting(false);
        }
    }

    function handleKeyPress(key: KeypadKey) {
        if (key.kind === "digit") {
            setPin((current) => (current.length < 4 ? `${current}${key.value}` : current));
            return;
        }

        if (key.kind === "clear") {
            setPin("");
            return;
        }

        setPin((current) => current.slice(0, -1));
    }

    return (
        <section className="auth-card">
            <div className="auth-heading">
                <span className="eyebrow">{text.siteName}</span>
                <h1>{isRegistering ? copy.registerTitle : copy.loginTitle}</h1>
                <p>{isRegistering ? copy.registerDescription : copy.loginDescription}</p>
            </div>
            <form className="auth-form" onSubmit={handleSubmit}>
                <label>
                    <span>{copy.accountId}</span>
                    <input
                        autoComplete="username"
                        maxLength={32}
                        name="username"
                        required
                        value={username}
                        onChange={(event) => setUsername(event.target.value)}
                    />
                </label>
                {isRegistering ? (
                    <label>
                        <span>{copy.nickname}</span>
                        <input
                            autoComplete="nickname"
                            maxLength={32}
                            name="nickname"
                            required
                            value={nickname}
                            onChange={(event) => setNickname(event.target.value)}
                        />
                    </label>
                ) : null}
                <div className="pin-entry">
                    <div className="pin-label-row">
                        <span className="field-label">{copy.pin}</span>
                        <span className="pin-count">{pin.length} / 4</span>
                    </div>
                    <div className="pin-display" role="status" aria-label={copy.pinEntry}>
                        {Array.from({ length: 4 }, (_, index) => (
                            <span
                                className={`pin-indicator${index < pin.length ? " is-filled" : ""}`}
                                aria-hidden="true"
                                key={index}
                            />
                        ))}
                        <span className="visually-hidden">
                            {copy.pinEntry}: {pin.length} / 4
                        </span>
                    </div>
                    <small className="pin-hint">{copy.pinHint}</small>
                    <div className="pin-keypad" role="group" aria-label={copy.keypad}>
                        {keypad.map((key) => {
                            const keyId = key.kind === "digit" ? `digit-${key.value}` : key.kind;
                            const label =
                                key.kind === "digit"
                                    ? locale === "ja"
                                        ? `${key.value}を入力`
                                        : `Enter ${key.value}`
                                    : key.kind === "clear"
                                      ? copy.clearPin
                                      : copy.deleteLastDigit;

                            return (
                                <button
                                    className={`keypad-key${key.kind === "digit" ? "" : " keypad-action"}`}
                                    type="button"
                                    aria-label={label}
                                    disabled={
                                        isSubmitting || (key.kind === "digit" && pin.length >= 4)
                                    }
                                    key={keyId}
                                    onClick={() => handleKeyPress(key)}
                                >
                                    {key.kind === "digit"
                                        ? key.value
                                        : key.kind === "clear"
                                          ? "AC"
                                          : "⌫"}
                                </button>
                            );
                        })}
                    </div>
                </div>
                {error ? (
                    <p className="form-error" role="alert">
                        {error}
                    </p>
                ) : null}
                <button
                    className="primary-button auth-submit"
                    disabled={
                        isSubmitting ||
                        username.trim().length === 0 ||
                        (isRegistering && nickname.trim().length === 0) ||
                        pin.length !== 4
                    }
                    type="submit"
                >
                    {isSubmitting
                        ? copy.submitting
                        : isRegistering
                          ? copy.registerSubmit
                          : copy.loginSubmit}
                </button>
            </form>
            <p className="auth-switch">
                {isRegistering ? copy.haveAccount : copy.noAccount}{" "}
                <Link href={isRegistering ? "/login" : "/register"}>
                    {isRegistering ? text.signIn : text.createAccount}
                </Link>
            </p>
        </section>
    );
}
