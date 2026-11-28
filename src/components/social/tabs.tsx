import Link from "next/link";

export type Tab = { href: string; label: string; active: boolean };

export function Tabs({ tabs }: { tabs: Tab[] }) {
  return (
    <nav className="flex gap-1 overflow-x-auto border-b border-zinc-200 dark:border-zinc-800">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.active ? "page" : undefined}
          className={`-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-medium ${
            tab.active ? "border-foreground text-foreground" : "border-transparent text-zinc-500 hover:text-foreground"
          }`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
