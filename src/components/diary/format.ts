// Diary days are calendar dates (YYYY-MM-DD) with no time zone: format them in UTC
// so the day never shifts.
const dayFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const monthFormat = new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" });

const toDate = (day: string) => new Date(`${day}T00:00:00Z`);

/** "Dec 20, 2026" */
export const formatDay = (day: string) => dayFormat.format(toDate(day));

/** "December 2026" */
export const formatMonth = (day: string) => monthFormat.format(toDate(day));
