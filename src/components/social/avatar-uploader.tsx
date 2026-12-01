"use client";

import { useRef, useState, useTransition, type ChangeEvent } from "react";
import { createAvatarUpload, removeAvatar, saveAvatar } from "@/lib/actions/avatar";
import { AVATAR_MAX_BYTES, AVATAR_TYPES } from "@/lib/avatar";
import { Button } from "@/components/ui/button";

/** Profile photo picker: uploads straight to Cloudinary with a signature from the server. */
export function AvatarUploader({ children, hasPhoto }: { children: React.ReactNode; hasPhoto: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function pick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow picking the same file again
    if (!file) return;
    setError(null);
    if (!AVATAR_TYPES.includes(file.type)) return setError("Use a JPG, PNG or WebP image.");
    if (file.size > AVATAR_MAX_BYTES) return setError("That image is over 5 MB.");

    const localPreview = URL.createObjectURL(file);
    setPreview(localPreview);
    startTransition(async () => {
      try {
        const upload = await createAvatarUpload();
        if (!upload.ok) throw new Error(upload.error);

        const form = new FormData();
        for (const [key, value] of Object.entries(upload.fields)) form.append(key, value);
        form.append("file", file);
        const res = await fetch(upload.url, { method: "POST", body: form });
        const body = (await res.json().catch(() => null)) as { public_id?: string } | null;
        if (!res.ok || !body?.public_id) throw new Error("The upload failed. Please try again.");

        const saved = await saveAvatar(body.public_id);
        if (!saved.ok) throw new Error(saved.error);
      } catch (err) {
        setError(err instanceof Error ? err.message : "The upload failed. Please try again.");
      } finally {
        setPreview(null);
        URL.revokeObjectURL(localPreview);
      }
    });
  }

  function remove() {
    setError(null);
    startTransition(async () => {
      const result = await removeAvatar();
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div className="flex items-center gap-4">
      <div className={`relative size-20 shrink-0 ${pending ? "opacity-60" : ""}`}>
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- local blob preview
          <img src={preview} alt="" className="size-20 rounded-full object-cover" />
        ) : (
          children
        )}
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" className="h-9" disabled={pending} onClick={() => input.current?.click()}>
            {pending ? "Saving…" : hasPhoto ? "Change photo" : "Add a photo"}
          </Button>
          {hasPhoto && !pending && (
            <Button variant="ghost" className="h-9 text-muted" onClick={remove}>
              Remove
            </Button>
          )}
        </div>
        <p className="text-xs text-muted">JPG, PNG or WebP, up to 5 MB.</p>
        {error && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </div>
      <input ref={input} type="file" accept={AVATAR_TYPES.join(",")} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={pick} />
    </div>
  );
}
