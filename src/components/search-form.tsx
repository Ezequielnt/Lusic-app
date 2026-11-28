import Form from "next/form";

export function SearchForm({
  defaultValue = "",
  type = "artists",
  autoFocus = false,
}: {
  defaultValue?: string;
  type?: "albums" | "artists";
  autoFocus?: boolean;
}) {
  return (
    <Form action="/search" role="search" className="flex w-full gap-2">
      <input type="hidden" name="type" value={type} />
      <label htmlFor="q" className="sr-only">
        Search artists and albums
      </label>
      <input
        id="q"
        name="q"
        type="search"
        defaultValue={defaultValue}
        placeholder="Search artists or albums…"
        autoFocus={autoFocus}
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
