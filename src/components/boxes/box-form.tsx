"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { createBox, deleteBox, updateBox } from "@/lib/actions/boxes";
import { BOX_LIMITS } from "@/lib/social/limits";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";

type Initial = { title: string; description: string; ranked: boolean };

/** Creates a box (no `boxId`) or edits its title, description and ranking. */
export function BoxForm({
  boxId,
  initial = { title: "", description: "", ranked: false },
  firstAlbum,
  ownerUsername,
}: {
  boxId?: string;
  initial?: Initial;
  /** When creating from an album page, that album goes in first. */
  firstAlbum?: { mbid: string; title: string };
  ownerUsername?: string | null;
}) {
  const router = useRouter();
  const [description, setDescription] = useState(initial.description);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    const form = new FormData(event.currentTarget);
    const input = { title: String(form.get("title")), description, ranked: form.get("ranked") === "on" };

    startTransition(async () => {
      if (boxId) {
        const result = await updateBox(boxId, input);
        if (result.ok) setSaved(true);
        else setError(result.error);
        return;
      }
      const result = await createBox(input, firstAlbum?.mbid);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push(`/box/${result.id}/edit`);
    });
  }

  function handleDelete() {
    if (!boxId) return;
    setError(null);
    startTransition(async () => {
      const result = await deleteBox(boxId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push(ownerUsername ? `/u/${ownerUsername}/boxes` : "/boxes");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Field
        id="title"
        label="Title"
        defaultValue={initial.title}
        required
        maxLength={BOX_LIMITS.title}
        placeholder="Albums for a rainy Sunday"
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="description" className="text-sm font-medium">
          Description <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id="description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={3}
          maxLength={BOX_LIMITS.description}
          placeholder="What ties these albums together?"
          className="w-full resize-y rounded-lg border border-line-strong bg-transparent p-3 text-base outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25"
        />
      </div>
      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          name="ranked"
          defaultChecked={initial.ranked}
          className="mt-0.5 size-4 accent-[var(--accent)]"
        />
        <span>
          <span className="font-medium">Ranked</span>
          <span className="block text-muted">Number the albums, like a top 10.</span>
        </span>
      </label>
      {firstAlbum && (
        <p className="text-sm text-muted">
          <span className="font-medium text-foreground">{firstAlbum.title}</span> will be the first album in it.
        </p>
      )}
      {error && <Alert>{error}</Alert>}
      {saved && <Alert tone="success">Box saved.</Alert>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : boxId ? "Save changes" : "Create box"}
        </Button>
        {boxId &&
          (confirmDelete ? (
            <span className="flex items-center gap-2 text-sm">
              Delete this box?
              <Button variant="danger" className="h-9 px-3" onClick={handleDelete} disabled={pending}>
                Delete
              </Button>
              <Button variant="ghost" className="h-9 px-3" onClick={() => setConfirmDelete(false)} disabled={pending}>
                Cancel
              </Button>
            </span>
          ) : (
            <Button variant="ghost" className="h-9 px-3 text-red-700 dark:text-red-400" onClick={() => setConfirmDelete(true)}>
              Delete box
            </Button>
          ))}
      </div>
    </form>
  );
}
