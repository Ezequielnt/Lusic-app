import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/db";
import { getSession } from "@/lib/session";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { ProfileForm } from "@/components/social/profile-form";

export const metadata: Metadata = { title: "Edit profile" };

export default function ProfileSettingsPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-6 sm:py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Edit profile</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-900" />}>
        <Settings />
      </Suspense>
    </main>
  );
}

async function Settings() {
  const session = await getSession();
  if (!session) redirect("/sign-in?next=/settings/profile");

  const profile = await db.query.user.findFirst({
    where: (user, { eq }) => eq(user.id, session.user.id),
    columns: { name: true, username: true, bio: true },
  });
  if (!profile) redirect("/sign-in");

  return (
    <>
      <ProfileForm initial={{ name: profile.name, username: profile.username ?? "", bio: profile.bio ?? "" }} />
      <div className="flex items-center justify-between border-t border-zinc-200 pt-4 text-sm dark:border-zinc-800">
        {profile.username ? (
          <Link href={`/u/${profile.username}`} className="text-zinc-500 underline-offset-4 hover:underline">
            View your profile
          </Link>
        ) : (
          <span />
        )}
        <SignOutButton />
      </div>
    </>
  );
}
