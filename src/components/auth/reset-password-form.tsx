"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!token || searchParams.get("error")) {
    return (
      <div className="flex flex-col gap-4 text-center">
        <Alert>This reset link is invalid or has expired.</Alert>
        <Link href="/forgot-password" className="text-sm font-medium underline-offset-4 hover:underline">
          Request a new link
        </Link>
      </div>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get("password"));
    if (newPassword !== String(form.get("confirm"))) {
      setError("Passwords don't match.");
      return;
    }

    setPending(true);
    const { error } = await authClient.resetPassword({ newPassword, token: token! });
    if (error) {
      setPending(false);
      setError(error.message ?? "Could not reset your password. Please try again.");
      return;
    }
    router.push("/sign-in?reset=1");
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Field
        id="password"
        label="New password"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        hint="At least 8 characters."
      />
      <Field id="confirm" label="Confirm new password" type="password" autoComplete="new-password" required />
      {error && <Alert>{error}</Alert>}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Set new password"}
      </Button>
    </form>
  );
}
