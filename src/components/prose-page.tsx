import type { ReactNode } from "react";

/** Layout for long-form text pages (About, Privacy, Terms). */
export function ProsePage({
  title,
  intro,
  updated,
  children,
}: {
  title: string;
  intro?: ReactNode;
  updated?: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-8 sm:py-12">
      <header className="flex flex-col gap-3">
        <h1 className="text-4xl font-bold tracking-tight">
          {title}
          <span className="text-accent">.</span>
        </h1>
        {intro && <p className="text-lg text-muted text-pretty">{intro}</p>}
        {updated && (
          <p className="text-sm text-muted">
            Last updated <time dateTime={updated}>{formatDate(updated)}</time>
          </p>
        )}
      </header>
      <div className="flex flex-col gap-8 leading-relaxed">{children}</div>
    </main>
  );
}

export function ProseSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 [&_a]:font-medium [&_a]:text-accent [&_a]:underline-offset-4 [&_a:hover]:underline [&_li]:pl-1 [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-1.5 [&_ul]:pl-5">
      <h2 className="text-xl font-bold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}
