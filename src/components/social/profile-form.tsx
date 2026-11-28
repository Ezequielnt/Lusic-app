"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { updateProfile } from "@/lib/actions/social";
import { PROFILE_LIMITS } from "@/lib/social/limits";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";

export function ProfileForm({
  initial,
}: {
  initial: { name: string; username: string; bio: string };
}) {
  const router = useRouter();
  const [bio, setBio] = useState(initial.bio);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    const form = new FormData(event.currentTarget);
    const input = {
      name: String(form.get("name")),
      username: String(form.get("username")),
      bio,
    };

    startTransition(async () => {
      const result = await updateProfile(input);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSaved(true);
      // The profile URL changes with the username.
      if (input.username.trim().toLowerCase() !== initial.username) {
        router.push(`/u/${input.username.trim().toLowerCase()}`);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Field id="name" label="Name" defaultValue={initial.name} required maxLength={PROFILE_LIMITS.name} />
      <Field
        id="username"
        label="Username"
        defaultValue={initial.username}
        required
        minLength={3}
        maxLength={30}
        pattern="[a-zA-Z0-9_.]+"
        autoCapitalize="none"
        hint="Your profile lives at /u/username. Changing it breaks old links."
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="bio" className="text-sm font-medium">
          Bio
        </label>
        <textarea
          id="bio"
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          rows={4}
          maxLength={PROFILE_LIMITS.bio}
          placeholder="A few words about your taste in music"
          className="w-full resize-y rounded-lg border border-zinc-300 bg-transparent p-3 text-base outline-none transition focus:border-foreground focus:ring-2 focus:ring-foreground/20 dark:border-zinc-700"
        />
        <p className="text-right text-xs text-zinc-500 tabular-nums">
          {bio.length}/{PROFILE_LIMITS.bio}
        </p>
      </div>
      {error && <Alert>{error}</Alert>}
      {saved && <Alert tone="success">Profile saved.</Alert>}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save profile"}
      </Button>
    </form>
  );
}
