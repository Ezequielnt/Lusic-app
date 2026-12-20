import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getSession } from "@/lib/session";
import { getDiary, type DiaryEntry } from "@/lib/social/diary";
import { getProfile } from "@/lib/social/profiles";
import { ArtistCredit } from "@/components/music/artist-credit";
import { Cover } from "@/components/music/cover";
import { formatMonth } from "@/components/diary/format";
import { Stars } from "@/components/ratings/stars";
import { ListSkeleton } from "@/components/social/list-skeleton";

export async function generateMetadata({ params }: PageProps<"/u/[username]/diary">): Promise<Metadata> {
  const { username } = await params;
  return { title: `@${username.toLowerCase()}'s diary` };
}

export default function UserDiaryPage({ params }: PageProps<"/u/[username]/diary">) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      {params.then(({ username }) => (
        <UserDiary username={username} />
      ))}
    </Suspense>
  );
}

async function UserDiary({ username }: { username: string }) {
  const profile = await getProfile(username);
  if (!profile) notFound();
  const [entries, session] = await Promise.all([getDiary(profile.id), getSession()]);

  if (entries.length === 0) {
    return (
      <p className="py-6 text-sm text-muted">
        {session?.user.id === profile.id
          ? "Your diary is empty. Use “Log a listen” on an album page to note the day you listened to it."
          : `${profile.name} hasn't logged any listens yet.`}
      </p>
    );
  }

  // Group by month, keeping the newest-first order.
  const months: { key: string; entries: DiaryEntry[] }[] = [];
  for (const entry of entries) {
    const key = entry.listenedOn.slice(0, 7);
    if (months.at(-1)?.key !== key) months.push({ key, entries: [] });
    months.at(-1)!.entries.push(entry);
  }

  return (
    <div className="flex flex-col gap-8">
      {months.map((month) => (
        <section key={month.key} className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            {formatMonth(`${month.key}-01`)}
          </h2>
          <ol className="flex flex-col divide-y divide-line">
            {month.entries.map((entry) => (
              <DiaryRow key={entry.id} entry={entry} />
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

function DiaryRow({ entry }: { entry: DiaryEntry }) {
  const href = `/album/${entry.album.mbid}`;
  return (
    <li className="flex gap-3 py-3">
      <time
        dateTime={entry.listenedOn}
        className="w-8 shrink-0 pt-1 text-center font-display text-xl font-semibold tabular-nums text-muted"
      >
        {Number(entry.listenedOn.slice(8, 10))}
      </time>
      <Link href={href} className="w-12 shrink-0 sm:w-14">
        <Cover src={entry.album.coverUrl} alt={`Cover of ${entry.album.title}`} size={250} />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="truncate font-medium">
          <Link href={href} className="underline-offset-4 hover:underline">
            {entry.album.title}
          </Link>
          {entry.album.year && <span className="font-normal text-muted"> {entry.album.year}</span>}
        </p>
        <ArtistCredit artists={entry.album.artists} className="truncate text-sm text-muted" />
        <div className="flex items-center gap-2 text-xs text-muted">
          {entry.score !== null && <Stars score={entry.score} className="size-3.5" />}
          {entry.relisten && (
            <span className="inline-flex items-center gap-1" title="Listened before">
              <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5" />
              </svg>
              Relisten
            </span>
          )}
        </div>
        {entry.note && <p className="mt-1 whitespace-pre-line break-words text-sm">{entry.note}</p>}
      </div>
    </li>
  );
}
