import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage, ProseSection } from "@/components/prose-page";
import { DONATE_URL, ISSUES_URL, SOURCE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: "What Lusic is, where its music data comes from, and how it is funded.",
};

export default function AboutPage() {
  return (
    <ProsePage
      title="About"
      intro="Lusic is a place to rate, review and discover albums and artists, and to follow what your friends are listening to."
    >
      <ProseSection title="Non-profit">
        <p>
          Lusic has no ads, no premium tier and no tracking. It does not sell or share your data. It only exists to be
          a good place to talk about music.
        </p>
        <p>
          Running it still costs money (hosting, the database and email).{" "}
          {DONATE_URL ? (
            <>
              If you enjoy Lusic, you can <a href={DONATE_URL}>chip in with a donation</a>. Donations only go toward
              those costs.
            </>
          ) : (
            <>Donations will cover those costs once they open.</>
          )}
        </p>
      </ProseSection>

      <ProseSection title="Open source">
        <p>
          Lusic is free software under the{" "}
          <a href="https://www.gnu.org/licenses/agpl-3.0.html">GNU Affero General Public License v3.0</a>. You can
          read, run and improve <a href={SOURCE_URL}>the source code on GitHub</a>. Bug reports and ideas are welcome
          as <a href={ISSUES_URL}>issues</a>.
        </p>
      </ProseSection>

      <ProseSection title="Credits">
        <p>Lusic stands on the work of open music communities:</p>
        <ul>
          <li>
            Album, artist and release data comes from <a href="https://musicbrainz.org">MusicBrainz</a>, the open
            music encyclopedia. Its core data is in the public domain (
            <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a>). If something is missing or wrong,
            you can fix it there and Lusic will pick it up.
          </li>
          <li>
            Cover images come from the <a href="https://coverartarchive.org">Cover Art Archive</a>, a joint project
            of MusicBrainz and the <a href="https://archive.org">Internet Archive</a>. Album art belongs to its
            respective copyright holders.
          </li>
        </ul>
        <p>
          Lusic is not affiliated with or endorsed by MusicBrainz, the MetaBrainz Foundation or the Internet Archive.
        </p>
      </ProseSection>

      <ProseSection title="The fine print">
        <p>
          Read the <Link href="/privacy">privacy policy</Link> to see what data Lusic keeps, and the{" "}
          <Link href="/terms">terms of use</Link> for the house rules.
        </p>
      </ProseSection>
    </ProsePage>
  );
}
