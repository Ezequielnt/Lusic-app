"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";

export function SignUpForm() {
  const router = useRouter();
  const next = safeRedirectPath(useSearchParams().get("next"));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim();

    const { data, error } = await authClient.signUp.email({
      name: String(form.get("name")).trim(),
      username: String(form.get("username")).trim(),
      email,
      password: String(form.get("password")),
      // Where the email verification link lands after activating the account.
      callbackURL: next,
    });

    if (error) {
      setPending(false);
      setError(error.message ?? "Could not create your account. Please try again.");
      return;
    }
    // Without required email verification the new user is signed in right away.
    if (data?.token) {
      router.push(next);
      router.refresh();
      return;
    }
    setPending(false);
    setSentTo(email);
  }

  if (sentTo) {
    return (
      <div className="flex flex-col gap-4 text-center">
        <Alert tone="success">
          We sent a verification link to <strong>{sentTo}</strong>. Open it to activate your account.
        </Alert>
        <Link href="/sign-in" className="text-sm font-medium underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field id="name" label="Name" autoComplete="name" required maxLength={60} />
        <Field
          id="username"
          label="Username"
          autoComplete="username"
          required
          minLength={3}
          maxLength={30}
          pattern="[a-zA-Z0-9_.]+"
          hint="3–30 characters: letters, numbers, dots and underscores."
        />
        <Field id="email" label="Email" type="email" autoComplete="email" required />
        <Field
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          hint="At least 8 characters."
        />
        {error && <Alert>{error}</Alert>}
        <Button type="submit" disabled={pending}>
          {pending ? "Creating account…" : "Create account"}
        </Button>
        <p className="text-center text-xs text-muted">
          By signing up you agree to the{" "}
          <Link href="/terms" className="underline underline-offset-2 hover:text-foreground">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline underline-offset-2 hover:text-foreground">
            privacy policy
          </Link>
          .
        </p>
      </form>

      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href={next === "/" ? "/sign-in" : `/sign-in?next=${encodeURIComponent(next)}`} className="font-medium text-foreground underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
