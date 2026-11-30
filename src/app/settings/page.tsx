import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { getSession } from "@/lib/session";
import { DeleteAccountForm } from "@/components/auth/delete-account-form";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { ThemePicker } from "@/components/theme-picker";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-8 px-4 py-6 sm:py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>

      <Section title="Appearance">
        <ThemePicker />
      </Section>

      {/* Account options need the session, so they stream in. */}
      <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-surface" />}>
        <AccountSettings />
      </Suspense>
    </main>
  );
}

async function AccountSettings() {
  const session = await getSession();

  if (!session) {
    return (
      <Section title="Account">
        <p className="text-sm text-muted">
          <Link href="/sign-in?next=/settings" className="font-medium text-accent underline-offset-4 hover:underline">
            Sign in
          </Link>{" "}
          to manage your account.
        </p>
      </Section>
    );
  }

  return (
    <Section title="Account">
      <div className="flex flex-col divide-y divide-line rounded-xl border border-line">
        <div className="flex items-center justify-between gap-3 p-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{session.user.email}</p>
            <p className="text-xs text-muted">Signed in</p>
          </div>
          <SignOutButton />
        </div>
        <Link href="/settings/profile" className="flex items-center justify-between p-3 text-sm hover:bg-surface">
          Edit profile
          <span aria-hidden="true" className="text-muted">
            ›
          </span>
        </Link>
      </div>
      <DeleteAccountForm />
    </Section>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">{title}</h2>
      {children}
    </section>
  );
}
