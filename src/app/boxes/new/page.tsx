import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getAlbum, isMbid } from "@/lib/music/catalog";
import { getSession } from "@/lib/session";
import { BoxForm } from "@/components/boxes/box-form";

export const metadata: Metadata = { title: "New box" };

export default function NewBoxPage({ searchParams }: PageProps<"/boxes/new">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-6 sm:py-10">
      <h1 className="text-2xl font-semibold tracking-tight">New box</h1>
      <Suspense fallback={<div className="h-80 animate-pulse rounded-xl bg-surface" />}>
        {searchParams.then(({ album }) => (
          <NewBox albumMbid={typeof album === "string" && isMbid(album) ? album : null} />
        ))}
      </Suspense>
    </main>
  );
}

async function NewBox({ albumMbid }: { albumMbid: string | null }) {
  const session = await getSession();
  if (!session) {
    redirect(`/sign-in?next=${encodeURIComponent(albumMbid ? `/boxes/new?album=${albumMbid}` : "/boxes/new")}`);
  }
  const album = albumMbid ? await getAlbum(albumMbid).catch(() => null) : null;
  return <BoxForm firstAlbum={album ? { mbid: album.mbid, title: album.title } : undefined} />;
}
