import { getSession } from "@/lib/session";
import { BottomNav } from "./bottom-nav";

/** Reads the session for the bottom nav. Render it behind a <Suspense> boundary. */
export async function BottomNavWithSession() {
  const session = await getSession();
  return <BottomNav signedIn={Boolean(session)} username={session?.user.username ?? null} />;
}

/** Static stand-in shown while the session loads (no URL access, so it can prerender). */
export function BottomNavPlaceholder() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-x-0 bottom-0 z-20 h-[calc(4rem+env(safe-area-inset-bottom))] border-t border-line bg-background/95 sm:hidden"
    />
  );
}
