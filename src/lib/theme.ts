/** Theme preference, stored per device in localStorage. */
export type ThemePreference = "system" | "light" | "dark";

export const THEME_STORAGE_KEY = "lusic-theme";

/**
 * Applies a preference to the page: sets or clears data-theme on <html> and
 * points the browser's theme-color at the chosen background (--background in globals.css).
 * Kept self-contained: it is also inlined as a script that runs before paint.
 */
export function applyTheme(preference: string | null) {
  const root = document.documentElement;
  const theme = preference === "light" || preference === "dark" ? preference : null;
  if (theme) root.setAttribute("data-theme", theme);
  else root.removeAttribute("data-theme");

  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    const media = meta.getAttribute("media") ?? "";
    const forTheme = media.includes("dark") ? "dark" : "light";
    meta.setAttribute("content", { light: "#fbf8f3", dark: "#0d1424" }[theme ?? forTheme]);
  });
}
