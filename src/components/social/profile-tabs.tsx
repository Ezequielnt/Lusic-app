"use client";

import { usePathname } from "next/navigation";
import { Tabs } from "./tabs";

export function ProfileTabs({ username }: { username: string }) {
  const pathname = usePathname();
  const base = `/u/${username}`;
  return (
    <Tabs
      tabs={[
        { href: base, label: "Activity", active: pathname === base },
        { href: `${base}/diary`, label: "Diary", active: pathname === `${base}/diary` },
        { href: `${base}/boxes`, label: "Boxes", active: pathname === `${base}/boxes` },
        { href: `${base}/likes`, label: "Likes", active: pathname === `${base}/likes` },
        { href: `${base}/followers`, label: "Followers", active: pathname === `${base}/followers` },
        { href: `${base}/following`, label: "Following", active: pathname === `${base}/following` },
      ]}
    />
  );
}
