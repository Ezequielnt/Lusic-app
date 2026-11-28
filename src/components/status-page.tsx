import type { ReactNode } from "react";

/** Full-page message for 404s and errors, in Lusic's style. */
export function StatusPage({
  code,
  title,
  children,
  actions,
}: {
  code: string;
  title: string;
  children: ReactNode;
  actions: ReactNode;
}) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="flex max-w-md flex-col items-center gap-5 text-center">
        <VinylIcon />
        <p className="font-display text-6xl font-bold tracking-tight tabular-nums sm:text-7xl">
          {code}
          <span className="text-accent">.</span>
        </p>
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-balance">{title}</h1>
          <div className="text-muted">{children}</div>
        </div>
        <div className="mt-2 flex flex-wrap justify-center gap-3">{actions}</div>
      </div>
    </main>
  );
}

/** A record with its needle lifted. */
function VinylIcon() {
  return (
    <svg viewBox="0 0 64 64" className="size-16 text-muted" fill="none" aria-hidden="true">
      <circle cx="28" cy="34" r="22" fill="currentColor" opacity=".15" />
      <circle cx="28" cy="34" r="22" stroke="currentColor" strokeWidth="2" />
      <circle cx="28" cy="34" r="14" stroke="currentColor" strokeWidth="1" opacity=".5" />
      <circle cx="28" cy="34" r="6" fill="var(--accent)" />
      <circle cx="28" cy="34" r="1.5" fill="var(--background)" />
      <path d="M54 6v16l-8 10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="54" cy="6" r="3" fill="currentColor" />
    </svg>
  );
}

export const primaryActionClass =
  "inline-flex h-11 items-center rounded-lg bg-accent px-5 text-sm font-medium text-on-accent hover:opacity-90";
export const secondaryActionClass =
  "inline-flex h-11 items-center rounded-lg border border-line-strong px-5 text-sm font-medium hover:bg-surface";
