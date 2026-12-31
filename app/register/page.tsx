import { Suspense } from "react";
import { AuthPanel } from "@/components/auth/auth-panel";
import { AuthLoading } from "@/components/auth/auth-loading";

export default function RegisterPage() {
    return (
        <Suspense fallback={<AuthLoading />}>
            <AuthPanel mode="register" />
        </Suspense>
    );
}
