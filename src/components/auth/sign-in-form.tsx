"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";

export function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const next = safeRedirectPath(searchParams.get("next"));
  const notice = searchParams.get("reset")
    ? "Your password was updated. You can sign in now."
    : null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    const form = new FormData(event.currentTarget);
    const identifier = String(form.get("identifier")).trim();
    const password = String(form.get("password"));

    const { error } = identifier.includes("@")
      ? await authClient.signIn.email({ email: identifier, password, callbackURL: next })
      : await authClient.signIn.username({ username: identifier, password });

    if (error) {
      setPending(false);
      setError(
        error.status === 403
          ? "Please verify your email first. We've sent you a new verification link."
          : (error.message ?? "Could not sign in. Please try again."),
      );
      return;
    }

    router.push(next);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-5">
      {notice && <Alert tone="success">{notice}</Alert>}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field id="identifier" label="Email or username" autoComplete="username" required />
        <Field id="password" label="Password" type="password" autoComplete="current-password" required />
        <div className="-mt-2 text-right">
          <Link href="/forgot-password" className="text-sm text-zinc-500 underline-offset-4 hover:underline">
            Forgot your password?
          </Link>
        </div>
        {error && <Alert>{error}</Alert>}
        <Button type="submit" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <p className="text-center text-sm text-zinc-500">
        New to Lusic?{" "}
        <Link href={next === "/" ? "/sign-up" : `/sign-up?next=${encodeURIComponent(next)}`} className="font-medium text-foreground underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
