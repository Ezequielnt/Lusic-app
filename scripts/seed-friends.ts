/**
 * Development seed: creates test accounts with random ratings, reviews and follows,
 * and makes them mutual friends of an existing user so the social features have data.
 *
 *   npx tsx --env-file=.env scripts/seed-friends.ts <your-username>          # create
 *   npx tsx --env-file=.env scripts/seed-friends.ts <your-username> --reset  # recreate
 *   npx tsx --env-file=.env scripts/seed-friends.ts --remove                 # delete them
 *   npx tsx --env-file=.env scripts/seed-friends.ts --tracks                 # add track ratings
 *   npx tsx --env-file=.env scripts/seed-friends.ts --big3                   # fill their Big 3s
 *   npx tsx --env-file=.env scripts/seed-friends.ts --boxes                  # give them a few boxes
 *   npx tsx --env-file=.env scripts/seed-friends.ts --likes                  # like reviews, albums and songs
 *   npx tsx --env-file=.env scripts/seed-friends.ts --top3                   # pick top 3 songs from their track ratings
 *
 * --tracks makes the test accounts rate the songs of albums they rated, close to their
 * album score. Only albums whose tracklist is already stored count (open them once).
 *
 * Test accounts use @lusic.test emails and the password "password123".
 * Ratings only use albums and artists already cached in the database, so browse a few
 * artists first if the catalog is empty. Never run this against production.
 */
import { randomBytes } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import pg from "pg";

const TEST_DOMAIN = "lusic.test";
const PASSWORD = "password123";

const PEOPLE = [
  { name: "Sofía Martínez", username: "sofi.vinyl", bio: "Indie, shoegaze and anything with a lot of reverb." },
  { name: "Mateo Fernández", username: "mateo_beats", bio: "Hip-hop head. Will defend every 2000s album." },
  { name: "Valentina Ruiz", username: "valen.pop", bio: "Pop girlie. Bridges are the best part of a song." },
  { name: "Lucas Gómez", username: "lucasg", bio: "I rate harshly so my 5 stars mean something." },
  { name: "Camila Torres", username: "cami.listens", bio: "Album-a-day challenge, year three." },
  { name: "Joaquín Díaz", username: "joaco.radiohead", bio: "Kid A is a perfect album and I won't take questions." },
  { name: "Martina López", username: "marti_hyperpop", bio: "If it doesn't sound like a broken laptop, I'm not interested." },
  { name: "Tomás Herrera", username: "tomi.folk", bio: "Acoustic guitars and sad lyrics, please." },
];

const REVIEWS = {
  high: [
    "Front to back, no skips. This one lives in my head rent-free.",
    "The production on this is unreal. Every listen I notice something new.",
    "Cried on the bus listening to this. Ten out of ten experience.",
    "An instant classic. The second half is especially stunning.",
    "I didn't expect much and it ended up being my album of the year.",
  ],
  mid: [
    "Some great highs, but it drags a little in the middle.",
    "Solid, but I keep going back to their earlier stuff.",
    "Three or four excellent songs and a lot of filler around them.",
    "Grew on me after a few listens. Not their best, still good.",
  ],
  low: [
    "I wanted to love this, but it just didn't click for me.",
    "Too long and too safe. A couple of nice moments, that's it.",
    "Not for me. The singles were better on their own.",
  ],
};

// Each test account's three best-rated albums become its Big 3 (if it has none yet).
const BIG3_SQL = `
  insert into favorite_album (user_id, album_id, position)
  select user_id, album_id, position from (
    select ar.user_id, ar.album_id,
           row_number() over (partition by ar.user_id order by ar.score desc, random()) as position
    from album_rating ar
    join "user" u on u.id = ar.user_id and u.email like $1
    where not exists (select 1 from favorite_album f where f.user_id = ar.user_id)
  ) ranked
  where position <= 3`;

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const randInt = (min: number, max: number) => Math.floor(rand(min, max + 1));
const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];
const shuffle = <T,>(items: T[]) => [...items].sort(() => Math.random() - 0.5);
const clamp = (n: number) => Math.max(1, Math.min(10, Math.round(n)));
const daysAgo = (max: number) => new Date(Date.now() - rand(0, max) * 86_400_000);

const BOX_IDEAS = [
  { title: "Perfect albums, no skips", description: "Front to back. Don't touch shuffle.", ranked: true },
  { title: "Rainy Sunday listening", description: "Headphones, tea, window.", ranked: false },
  { title: "Albums that changed my taste", description: null, ranked: true },
  { title: "For the late-night drive", description: "Highway, 2 AM, volume up.", ranked: false },
  { title: "Underrated gems", description: "These deserve way more love.", ranked: false },
  { title: "My all-time top 10", description: null, ranked: true },
];

/** Gives each test account one or two boxes made from albums it rated (best first). */
async function seedBoxes(client: pg.Client) {
  const users = await client.query<{ id: string }>(`select id from "user" where email like $1`, [`%@${TEST_DOMAIN}`]);
  let created = 0;
  for (const { id } of users.rows) {
    const rated = (
      await client.query<{ album_id: string }>(
        `select album_id from album_rating where user_id = $1 order by score desc, random()`,
        [id],
      )
    ).rows.map((row) => row.album_id);
    if (rated.length < 4) continue;

    for (const idea of shuffle(BOX_IDEAS).slice(0, randInt(1, 2))) {
      const albums = idea.ranked ? rated.slice(0, Math.min(10, rated.length)) : shuffle(rated).slice(0, randInt(4, 9));
      const at = daysAgo(10);
      const { rows } = await client.query<{ id: string }>(
        `insert into box (user_id, title, description, ranked, created_at, updated_at)
         values ($1, $2, $3, $4, $5, $5) returning id`,
        [id, idea.title, idea.description, idea.ranked, at],
      );
      for (const [i, albumId] of albums.entries()) {
        await client.query(`insert into box_album (box_id, album_id, position, added_at) values ($1, $2, $3, $4)`, [
          rows[0].id,
          albumId,
          i + 1,
          at,
        ]);
      }
      created++;
    }
  }
  console.log(`Created ${created} boxes.`);
}

async function main() {
  const args = process.argv.slice(2);
  const remove = args.includes("--remove");
  const reset = args.includes("--reset");
  const tracks = args.includes("--tracks");
  const big3 = args.includes("--big3");
  const boxes = args.includes("--boxes");
  const likes = args.includes("--likes");
  const top3 = args.includes("--top3");
  const targetUsername = args.find((arg) => !arg.startsWith("--"));

  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set (run with --env-file=.env).");
  if (process.env.NODE_ENV === "production") throw new Error("Refusing to seed in production.");
  if (!remove && !tracks && !big3 && !boxes && !likes && !top3 && !targetUsername) throw new Error("Usage: seed-friends.ts <your-username> [--reset] | --remove");

  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  try {
    if (remove || reset) {
      // Ratings, reviews, follows, sessions and accounts cascade from the user row.
      const { rowCount } = await client.query(`delete from "user" where email like $1`, [`%@${TEST_DOMAIN}`]);
      console.log(`Removed ${rowCount} test accounts.`);
      if (remove) return;
    }

    if (likes) {
      // Test accounts like written reviews by anyone else; longer reviews get a few more likes.
      const { rowCount } = await client.query(
        `insert into review_like (user_id, review_id, created_at)
         select u.id, r.id, r.created_at + (random() * (now() - r.created_at))
         from "user" u
         join review r on r.user_id <> u.id and r.body is not null
         where u.email like $1 and random() < 0.15 + least(length(r.body), 400) / 2000.0
         on conflict do nothing`,
        [`%@${TEST_DOMAIN}`],
      );
      // Albums they rated highly, mostly recently, and some of those albums' songs.
      const albums = await client.query(
        `insert into album_like (user_id, album_id, created_at)
         select ar.user_id, ar.album_id, ar.updated_at
         from album_rating ar join "user" u on u.id = ar.user_id and u.email like $1
         where ar.score >= 8 and random() < 0.6
         on conflict do nothing`,
        [`%@${TEST_DOMAIN}`],
      );
      const tracks = await client.query(
        `insert into track_like (user_id, track_id, created_at)
         select tr.user_id, tr.track_id, tr.updated_at
         from track_rating tr join "user" u on u.id = tr.user_id and u.email like $1
         where tr.score >= 9 and random() < 0.5
         on conflict do nothing`,
        [`%@${TEST_DOMAIN}`],
      );
      console.log(`Added ${rowCount} review likes, ${albums.rowCount} album likes and ${tracks.rowCount} song likes.`);
      return;
    }

    if (top3) {
      // Each test account's three best-rated songs of an album (random tie-breaks) become
      // its top 3 there, for about 70% of the albums whose songs it rated (run --tracks first).
      const { rowCount } = await client.query(
        `insert into top_track (user_id, album_id, track_id, position)
         select user_id, album_id, track_id, pos from (
           select tr.user_id, t.album_id, t.id as track_id,
                  row_number() over (partition by tr.user_id, t.album_id order by tr.score desc, random()) as pos,
                  hashtext(tr.user_id || t.album_id::text) % 10 as bucket
           from track_rating tr
           join track t on t.id = tr.track_id
           join "user" u on u.id = tr.user_id and u.email like $1
         ) ranked
         where pos <= 3 and abs(bucket) < 7
           and not exists (select 1 from top_track x where x.user_id = ranked.user_id and x.album_id = ranked.album_id)
         on conflict do nothing`,
        [`%@${TEST_DOMAIN}`],
      );
      console.log(`Added ${rowCount} top 3 picks.`);
      return;
    }

    if (boxes) {
      await seedBoxes(client);
      return;
    }

    if (big3) {
      const { rowCount } = await client.query(BIG3_SQL, [`%@${TEST_DOMAIN}`]);
      console.log(`Added ${rowCount} Big 3 picks.`);
      return;
    }

    if (tracks) {
      // Each test rating of an album with a stored tracklist -> ratings for most of its songs.
      const { rowCount } = await client.query(
        `insert into track_rating (user_id, track_id, score, created_at, updated_at)
         select ar.user_id, t.id,
                greatest(1, least(10, ar.score + floor(random() * 5)::int - 2)),
                ar.created_at, ar.created_at
         from album_rating ar
         join "user" u on u.id = ar.user_id and u.email like $1
         join track t on t.album_id = ar.album_id
         where random() < 0.85
         on conflict do nothing`,
        [`%@${TEST_DOMAIN}`],
      );
      console.log(`Added ${rowCount} track ratings.`);
      return;
    }

    const target = await client.query<{ id: string }>(`select id from "user" where username = $1`, [
      targetUsername!.toLowerCase(),
    ]);
    if (!target.rows[0]) throw new Error(`No user with username "${targetUsername}".`);
    const targetId = target.rows[0].id;

    // Studio albums and EPs first; compilations and live albums make for odd ratings.
    const albums = (
      await client.query<{ id: string }>(
        `select id from album where cardinality(secondary_types) = 0 and cover_url is not null`,
      )
    ).rows.map((row) => row.id);
    const artists = (await client.query<{ id: string }>(`select id from artist`)).rows.map((row) => row.id);
    if (albums.length < 10) throw new Error("Not enough cached albums. Browse a few artists in the app first.");

    // A small set of "hits" that many people rate, so the popular / top-rated sections fill up.
    const hits = shuffle(albums).slice(0, Math.min(25, albums.length));
    const passwordHash = await hashPassword(PASSWORD);

    await client.query("begin");
    const ids: string[] = [];

    for (const person of PEOPLE) {
      const exists = await client.query(`select 1 from "user" where username = $1`, [person.username]);
      if (exists.rowCount) {
        console.log(`Skipping @${person.username} (already exists; use --reset to recreate).`);
        continue;
      }

      const id = randomBytes(16).toString("hex");
      const joined = daysAgo(60);
      await client.query(
        `insert into "user" (id, name, email, email_verified, username, bio, created_at, updated_at)
         values ($1, $2, $3, true, $4, $5, $6, $6)`,
        [id, person.name, `${person.username.replace(/\W/g, "")}@${TEST_DOMAIN}`, person.username, person.bio, joined],
      );
      await client.query(
        `insert into account (id, account_id, provider_id, user_id, password, created_at, updated_at)
         values ($1, $2, 'credential', $2, $3, $4, $4)`,
        [randomBytes(16).toString("hex"), id, passwordHash, joined],
      );
      ids.push(id);

      // Each person has a taste: some rate generously, some harshly.
      const bias = rand(-1.5, 1.5);
      const rated = new Set([
        ...shuffle(hits).slice(0, randInt(6, 14)),
        ...shuffle(albums).slice(0, randInt(5, 20)),
      ]);

      for (const albumId of rated) {
        const score = clamp(rand(4, 10) + bias);
        // Most activity in the last two weeks so the weekly sections and the feed have data.
        const at = Math.random() < 0.7 ? daysAgo(14) : daysAgo(45);
        await client.query(
          `insert into album_rating (user_id, album_id, score, created_at, updated_at) values ($1, $2, $3, $4, $4)`,
          [id, albumId, score, at],
        );
        if (Math.random() < 0.3) {
          const tone = score >= 8 ? "high" : score >= 5 ? "mid" : "low";
          await client.query(
            `insert into review (user_id, album_id, body, created_at, updated_at) values ($1, $2, $3, $4, $4)`,
            [id, albumId, pick(REVIEWS[tone]), at],
          );
        }
      }

      for (const artistId of shuffle(artists).slice(0, randInt(2, Math.min(6, artists.length)))) {
        const at = daysAgo(30);
        await client.query(
          `insert into artist_rating (user_id, artist_id, score, created_at, updated_at) values ($1, $2, $3, $4, $4)`,
          [id, artistId, clamp(rand(5, 10) + bias), at],
        );
      }

      // Mutual follow with the target user.
      for (const [follower, following] of [
        [targetId, id],
        [id, targetId],
      ]) {
        await client.query(
          `insert into follow (follower_id, following_id, created_at) values ($1, $2, $3) on conflict do nothing`,
          [follower, following, daysAgo(20)],
        );
      }
      console.log(`Created @${person.username} with ${rated.size} album ratings.`);
    }

    await client.query(BIG3_SQL, [`%@${TEST_DOMAIN}`]);

    // Some follows between the test accounts too, so their profiles aren't empty.
    for (const follower of ids) {
      for (const following of shuffle(ids.filter((id) => id !== follower)).slice(0, randInt(1, 4))) {
        await client.query(
          `insert into follow (follower_id, following_id, created_at) values ($1, $2, $3) on conflict do nothing`,
          [follower, following, daysAgo(20)],
        );
      }
    }

    await client.query("commit");
    console.log(`\nDone. Sign in as any of them with password "${PASSWORD}".`);
    console.log("Restart the dev server (or rate an album) to refresh the cached home page rankings.");
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
