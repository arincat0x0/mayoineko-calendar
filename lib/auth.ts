import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const SESSION_COOKIE = "mayoineko_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7;
const SCRYPT_OPTIONS = { N: 16_384, r: 8, p: 1 };

type SessionPayload = {
    userId: string;
    expiresAt: number;
};

function getSessionSecret() {
    const secret = process.env.SESSION_SECRET;

    if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
        throw new Error("SESSION_SECRET must contain at least 32 bytes.");
    }

    return secret;
}

export function assertSessionConfigured() {
    getSessionSecret();
}

function derivePin(pin: string, salt: string) {
    return new Promise<Buffer>((resolve, reject) => {
        scrypt(pin, salt, 64, SCRYPT_OPTIONS, (error, key) => {
            if (error) {
                reject(error);
                return;
            }

            resolve(key as Buffer);
        });
    });
}

export async function hashPin(pin: string) {
    const salt = randomBytes(16).toString("hex");
    const hash = await derivePin(pin, salt);

    return { salt, hash: hash.toString("hex") };
}

export async function verifyPin(pin: string, salt: string, expectedHash: string) {
    const actualHash = await derivePin(pin, salt);
    const expected = Buffer.from(expectedHash, "hex");

    return expected.length === actualHash.length && timingSafeEqual(expected, actualHash);
}

function sign(payload: string) {
    return createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
}

export async function createSession(userId: string) {
    const payload = Buffer.from(
        JSON.stringify({ userId, expiresAt: Date.now() + SESSION_MAX_AGE * 1000 }),
    ).toString("base64url");
    const value = `${payload}.${sign(payload)}`;
    const cookieStore = await cookies();

    cookieStore.set(SESSION_COOKIE, value, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: SESSION_MAX_AGE,
    });
}

export async function getSessionUserId() {
    const cookieStore = await cookies();
    const value = cookieStore.get(SESSION_COOKIE)?.value;

    if (!value) {
        return null;
    }

    const separatorIndex = value.lastIndexOf(".");
    if (separatorIndex < 1) {
        return null;
    }

    const payload = value.slice(0, separatorIndex);
    const receivedSignature = Buffer.from(value.slice(separatorIndex + 1), "base64url");
    const expectedSignature = Buffer.from(sign(payload), "base64url");

    if (
        receivedSignature.length !== expectedSignature.length ||
        !timingSafeEqual(receivedSignature, expectedSignature)
    ) {
        return null;
    }

    try {
        const session = JSON.parse(
            Buffer.from(payload, "base64url").toString("utf8"),
        ) as SessionPayload;

        if (
            typeof session.userId !== "string" ||
            typeof session.expiresAt !== "number" ||
            session.expiresAt <= Date.now()
        ) {
            return null;
        }

        return session.userId;
    } catch {
        return null;
    }
}

export async function clearSession() {
    const cookieStore = await cookies();
    cookieStore.delete(SESSION_COOKIE);
}
