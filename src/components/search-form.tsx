"use client";

import Form from "next/form";
import type { FormEvent } from "react";

/**
 * Picking one of the browser's autocomplete suggestions fires an `input` event that
 * isn't a typing InputEvent (Firefox) or is an "insertReplacementText" one (Chrome).
 * Searching right away saves a second tap. requestSubmit() still runs validation,
 * so clearing the field this way doesn't submit an empty search.
 */
function submitOnSuggestion(event: FormEvent<HTMLInputElement>) {
  const native = event.nativeEvent;
  const fromSuggestion = !(native instanceof InputEvent) || native.inputType === "insertReplacementText";
  if (fromSuggestion) event.currentTarget.form?.requestSubmit();
}

export function SearchForm({
  defaultValue = "",
  type = "artists",
  autoFocus = false,
}: {
  defaultValue?: string;
  type?: "albums" | "artists" | "boxes" | "people";
  autoFocus?: boolean;
}) {
  return (
    <Form action="/search" role="search" className="flex w-full gap-2">
      <input type="hidden" name="type" value={type} />
      <label htmlFor="q" className="sr-only">
        Search artists, albums, boxes and people
      </label>
      <input
        id="q"
        name="q"
        type="search"
        defaultValue={defaultValue}
        placeholder={type === "people" ? "Search people by name or @username…" : "Search artists, albums or people…"}
        autoFocus={autoFocus}
        onInput={submitOnSuggestion}
        required
        minLength={2}
        maxLength={100}
        className="h-11 min-w-0 flex-1 rounded-lg border border-line-strong bg-transparent px-3 text-base outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25"
      />
      <button
        type="submit"
        className="h-11 shrink-0 rounded-lg bg-accent px-4 text-sm font-medium text-on-accent hover:opacity-90"
      >
        Search
      </button>
    </Form>
  );
}
