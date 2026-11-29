import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage, ProseSection } from "@/components/prose-page";
import { ISSUES_URL, LEGAL_UPDATED, SOURCE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The house rules for using Lusic.",
};

export default function TermsPage() {
  return (
    <ProsePage
      title="Terms"
      intro="By using Lusic you agree to these terms. They are short on purpose."
      updated={LEGAL_UPDATED}
    >
      <ProseSection title="Your account">
        <ul>
          <li>You must be at least 13 years old to create an account.</li>
          <li>Keep your password safe. You are responsible for what happens on your account.</li>
          <li>One person per account, and don&apos;t pretend to be someone else.</li>
        </ul>
      </ProseSection>

      <ProseSection title="What you post">
        <p>
          You keep the rights to your reviews. By posting them, you let Lusic show them publicly on the site, which is
          the whole point. You can edit or delete them whenever you like.
        </p>
        <p>Please don&apos;t post:</p>
        <ul>
          <li>Harassment, hate speech or threats against anyone.</li>
          <li>Spam, ads or links to malware.</li>
          <li>Other people&apos;s personal information, or anything illegal.</li>
          <li>Content you don&apos;t have the right to share, such as full song lyrics.</li>
        </ul>
        <p>Lusic may remove content or suspend accounts that break these rules.</p>
      </ProseSection>

      <ProseSection title="Fair use of the service">
        <p>
          Don&apos;t try to break, overload or scrape Lusic, or get around its limits. If you want the music data in
          bulk, get it straight from <a href="https://musicbrainz.org/doc/MusicBrainz_Database">MusicBrainz</a>,
          which offers it for free.
        </p>
      </ProseSection>

      <ProseSection title="No warranty">
        <p>
          Lusic is a free, non-profit project run on a best-effort basis. It is provided &quot;as is&quot;, without
          any warranty: it may have bugs, be down, change or shut down. Music data comes from MusicBrainz and may be
          incomplete or wrong.
        </p>
      </ProseSection>

      <ProseSection title="Leaving">
        <p>
          You can stop using Lusic and <Link href="/settings/profile">delete your account</Link> at any time. See the{" "}
          <Link href="/privacy">privacy policy</Link> for what that removes.
        </p>
      </ProseSection>

      <ProseSection title="The code">
        <p>
          These terms cover the Lusic website. The <a href={SOURCE_URL}>source code</a> is a separate thing, licensed
          under the AGPL-3.0. Questions about these terms can go to an <a href={ISSUES_URL}>issue on GitHub</a>.
        </p>
      </ProseSection>
    </ProsePage>
  );
}
