import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage, ProseSection } from "@/components/prose-page";
import { ISSUES_URL, LEGAL_UPDATED, SOURCE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What data Lusic keeps, why, and how to delete it.",
};

export default function PrivacyPage() {
  return (
    <ProsePage
      title="Privacy"
      intro="Lusic keeps as little about you as it can, and never sells or shares it."
      updated={LEGAL_UPDATED}
    >
      <ProseSection title="What Lusic stores">
        <ul>
          <li>
            <strong>Your account:</strong> your email address, name, username, an optional bio and profile photo, and a hashed password
            (Lusic never sees or stores the password itself).
          </li>
          <li>
            <strong>What you post:</strong> your ratings, reviews, likes, boxes and the people you follow.
          </li>
          <li>
            <strong>Sessions:</strong> while you are signed in, Lusic keeps a session record with your IP address and
            browser (user agent), so you can stay signed in and so stolen sessions can be spotted.
          </li>
        </ul>
      </ProseSection>

      <ProseSection title="What is public">
        <p>
          Your name, username, profile photo, bio, ratings, reviews, likes, boxes, followers and the people you follow are public: anyone can see
          them on your profile, including people who are not signed in. Your email address is never shown to anyone.
        </p>
      </ProseSection>

      <ProseSection title="Cookies and tracking">
        <p>
          Lusic only uses the cookies it needs to keep you signed in. There are no ads, no analytics, no tracking
          pixels and no third-party cookies.
        </p>
      </ProseSection>

      <ProseSection title="Who else handles your data">
        <p>Lusic relies on a few services to run. They only process data to provide that service:</p>
        <ul>
          <li>
            <a href="https://supabase.com/privacy">Supabase</a> hosts the database.
          </li>
          <li>
            <a href="https://vercel.com/legal/privacy-policy">Vercel</a> hosts the website.
          </li>
          <li>
            <a href="https://resend.com/legal/privacy-policy">Resend</a> sends account emails (verification and
            password resets).
          </li>
          <li>
            <a href="https://cloudinary.com/privacy">Cloudinary</a> stores and serves profile photos. Photos are
            cropped to a small square when you upload them; the original file is not kept.
          </li>
        </ul>
        <p>
          When you browse albums, Lusic looks them up on MusicBrainz and the Cover Art Archive from its own servers.
          Cover images load straight from the Cover Art Archive, so they can see your IP address, as with any image on
          the web.
        </p>
      </ProseSection>

      <ProseSection title="Deleting your account">
        <p>
          You can delete your account at any time from <Link href="/settings">your settings</Link>. This
          permanently removes your account, profile photo, ratings, reviews, likes, boxes, follows and sessions straight away. It cannot be undone.
        </p>
      </ProseSection>

      <ProseSection title="Questions">
        <p>
          Lusic is an open-source project, so you can check exactly what it does in{" "}
          <a href={SOURCE_URL}>the source code</a>. For questions or requests about your data, open an{" "}
          <a href={ISSUES_URL}>issue on GitHub</a>. If this policy changes, the date at the top will change too.
        </p>
      </ProseSection>
    </ProsePage>
  );
}
