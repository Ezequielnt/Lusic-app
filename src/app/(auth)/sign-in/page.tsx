import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { SignInForm } from "@/components/auth/sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <AuthCard title="Welcome back" description="Sign in to rate and review music.">
      {/* The form reads search params, so it renders behind a boundary. */}
      <Suspense>
        <SignInForm />
      </Suspense>
    </AuthCard>
  );
}
