import { applyTheme, THEME_STORAGE_KEY } from "@/lib/theme";

/**
 * Runs before the first paint so a saved Light/Dark choice never flashes
 * the other theme. Rendered inside <head> by the root layout.
 */
export function ThemeScript() {
  const code = `try{(${applyTheme.toString()})(localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)}))}catch(e){}`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
