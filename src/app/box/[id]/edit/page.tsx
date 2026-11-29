import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { getBox } from "@/lib/social/boxes";
import { getSession } from "@/lib/session";
import { BoxAlbumEditor } from "@/components/boxes/box-album-editor";
import { BoxForm } from "@/components/boxes/box-form";

export const metadata: Metadata = { title: "Edit box" };

export default function EditBoxPage({ params }: PageProps<"/box/[id]/edit">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-6 sm:py-10">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-surface" />}>
        {params.then(({ id }) => (
          <EditBox id={id} />
        ))}
      </Suspense>
    </main>
  );
}

async function EditBox({ id }: { id: string }) {
  const session = await getSession();
  if (!session) redirect(`/sign-in?next=${encodeURIComponent(`/box/${id}/edit`)}`);
  const box = await getBox(id);
  if (!box || box.author.id !== session.user.id) notFound();

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Edit box</h1>
        <Link
          href={`/box/${box.id}`}
          className="inline-flex h-9 items-center rounded-lg bg-accent px-4 text-sm font-medium text-on-accent hover:opacity-90"
        >
          View box
        </Link>
      </div>
      <BoxAlbumEditor boxId={box.id} albums={box.albums} />
      <section className="flex flex-col gap-4 border-t border-line pt-6">
        <h2 className="text-base font-semibold">Details</h2>
        <BoxForm
          boxId={box.id}
          ownerUsername={box.author.username}
          initial={{ title: box.title, description: box.description ?? "", ranked: box.ranked }}
        />
      </section>
    </>
  );
}
