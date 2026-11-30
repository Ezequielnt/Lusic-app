/**
 * Lusic's mark: the "l" bent into a tonearm, resting on a record.
 * Uses the theme tokens, so it follows light and dark mode.
 */
export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="40" cy="40" r="21" fill="var(--accent)" />
      <circle cx="40" cy="40" r="14.5" fill="none" stroke="var(--background)" strokeOpacity=".35" strokeWidth="1.5" />
      <circle cx="40" cy="40" r="3" fill="var(--background)" />
      {/* A wider stroke in the page color carves a gap between the arm and the record. */}
      <path d="M17 7V37a11 11 0 0 0 11 11h6" fill="none" stroke="var(--background)" strokeWidth="15" strokeLinecap="round" />
      <path d="M17 7V37a11 11 0 0 0 11 11h6" fill="none" stroke="var(--foreground)" strokeWidth="8.5" strokeLinecap="round" />
    </svg>
  );
}
