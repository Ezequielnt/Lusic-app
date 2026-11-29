"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { deleteAccount } from "@/lib/actions/account";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";

export function DeleteAccountForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const password = String(new FormData(event.currentTarget).get("delete-password"));

    startTransition(async () => {
      const result = await deleteAccount(password);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push("/");
      router.refresh();
    });
  }

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-red-300 p-4 dark:border-red-900">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">Delete account</h2>
        <p className="text-sm text-muted">
          Permanently deletes your account, ratings, reviews and follows. This cannot be undone.
        </p>
      </div>

      {open ? (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <Field
            id="delete-password"
            label="Confirm with your password"
            type="password"
            autoComplete="current-password"
            required
            autoFocus
          />
          {error && <Alert>{error}</Alert>}
          <div className="flex gap-2">
            <Button
              type="submit"
              disabled={pending}
              variant="danger"
              className="flex-1"
            >
              {pending ? "Deleting…" : "Delete my account"}
            </Button>
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() => {
                setOpen(false);
                setError(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <Button variant="secondary" className="self-start" onClick={() => setOpen(true)}>
          Delete account…
        </Button>
      )}
    </section>
  );
}
