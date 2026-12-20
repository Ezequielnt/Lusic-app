import { getSession } from "@/lib/session";
import { countUnreadNotifications } from "@/lib/social/notifications";

/**
 * Unread notification count for the header bell. The header sits in the root
 * layout, which client-side navigation never re-renders, so the bell polls this.
 */
export async function GET() {
  const session = await getSession();
  const unread = session ? await countUnreadNotifications(session.user.id) : 0;
  return Response.json({ unread }, { headers: { "Cache-Control": "private, no-store" } });
}
