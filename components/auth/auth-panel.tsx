import { randomInt } from "node:crypto";
import { connection } from "next/server";
import { AuthForm } from "@/components/auth/auth-form";
import type { KeypadKey } from "@/components/auth/keypad-types";

type AuthPanelProps = {
    mode: "login" | "register";
};

function createKeypadLayout(): KeypadKey[] {
    const digits: KeypadKey[] = [
        { kind: "digit", value: "0" },
        { kind: "digit", value: "1" },
        { kind: "digit", value: "2" },
        { kind: "digit", value: "3" },
        { kind: "digit", value: "4" },
        { kind: "digit", value: "5" },
        { kind: "digit", value: "6" },
        { kind: "digit", value: "7" },
        { kind: "digit", value: "8" },
        { kind: "digit", value: "9" },
    ];

    for (let index = digits.length - 1; index > 0; index -= 1) {
        const swapIndex = randomInt(index + 1);
        [digits[index], digits[swapIndex]] = [digits[swapIndex], digits[index]];
    }

    return [...digits.slice(0, 9), { kind: "backspace" }, digits[9], { kind: "clear" }];
}

export async function AuthPanel({ mode }: AuthPanelProps) {
    await connection();
    return <AuthForm mode={mode} initialKeypad={createKeypadLayout()} />;
}
