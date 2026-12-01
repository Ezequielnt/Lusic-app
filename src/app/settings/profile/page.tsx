import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/db";
import { getSession } from "@/lib/session";
import { avatarUrl } from "@/lib/avatar";
import { AvatarUploader } from "@/components/social/avatar-uploader";
import { ProfileForm } from "@/components/social/profile-form";
import { UserAvatar } from "@/components/social/user-avatar";
import { Big3Manager } from "@/components/big3/big3-manager";
import { getBig3 } from "@/lib/social/favorites";

export const metadata: Metadata = { title: "Edit profile" };

export default function ProfileSettingsPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-6 sm:py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Edit profile</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-surface" />}>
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
    columns: { name: true, username: true, bio: true, image: true },
  });
  if (!profile) redirect("/sign-in");
  const big3 = await getBig3(session.user.id);

  return (
    <>
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Photo</h2>
        <AvatarUploader hasPhoto={avatarUrl(profile.image, 160) !== null}>
          <UserAvatar name={profile.name} image={profile.image} px={80} className="size-20 text-xl" />
        </AvatarUploader>
      </section>
      <ProfileForm initial={{ name: profile.name, username: profile.username ?? "", bio: profile.bio ?? "" }} />
      <Big3Manager albums={big3} />
      {profile.username && (
        <Link
          href={`/u/${profile.username}`}
          className="border-t border-line pt-4 text-sm text-muted underline-offset-4 hover:underline"
        >
          View your profile
        </Link>
      )}
    </>
  );
}
