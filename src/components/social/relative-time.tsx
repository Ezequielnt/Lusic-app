const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const absolute = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["day", 86_400_000],
  ["hour", 3_600_000],
  ["minute", 60_000],
];

/** "5 minutes ago", "yesterday"…; dates older than a week are shown in full. */
export function RelativeTime({ date, className = "text-xs text-zinc-500" }: { date: Date; className?: string }) {
  // Server Component: rendered once per request, so reading the clock is fine.
  // eslint-disable-next-line react-hooks/purity
  const diff = date.getTime() - Date.now();
  let label = absolute.format(date);

  if (Math.abs(diff) < 7 * 86_400_000) {
    label = "just now";
    for (const [unit, ms] of UNITS) {
      if (Math.abs(diff) >= ms) {
        label = relative.format(Math.round(diff / ms), unit);
        break;
      }
    }
  }

  return (
    <time dateTime={date.toISOString()} title={absolute.format(date)} className={className}>
      {label}
    </time>
  );
}
