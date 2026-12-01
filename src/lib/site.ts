/** Public links shown across the site. */

export const SOURCE_URL = "https://github.com/Ezequielnt/Lusic-app";
export const ISSUES_URL = `${SOURCE_URL}/issues`;

/**
 * Donation page (Ko-fi, Liberapay, GitHub Sponsors…). Set NEXT_PUBLIC_DONATE_URL
 * to show the "Donate" links; they stay hidden while it is empty.
 */
export const DONATE_URL = process.env.NEXT_PUBLIC_DONATE_URL || null;

/** Date shown on the privacy policy and terms. Update it when either changes. */
export const LEGAL_UPDATED = "2026-11-30";
