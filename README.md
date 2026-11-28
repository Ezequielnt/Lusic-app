# Lusic

A social network to rate, review and discover albums and artists. **Non-profit** and **open source**.

## Data sources

- [MusicBrainz](https://musicbrainz.org/doc/MusicBrainz_API): artist and release metadata (CC0)
- [Cover Art Archive](https://coverartarchive.org/): album covers
- [Last.fm API](https://www.last.fm/api): supplementary information (non-commercial use)

## Local development

Requirements: Docker with Docker Compose, and Node.js 24 or newer.

```bash
cp .env.example .env

# Database only, with the app running on your machine
docker compose up -d
npm install
npm run dev

# Or everything inside Docker
docker compose --profile app up -d

# Adminer (database UI) at http://localhost:8080
docker compose --profile tools up -d
```

After adding or updating npm dependencies, recreate the app container so it picks them up:

```bash
docker compose --profile app up -d --build --renew-anon-volumes
```

## Database

Lusic uses PostgreSQL with [Drizzle ORM](https://orm.drizzle.team/). The schema lives in `src/db/schema/`:

| File | Tables |
|---|---|
| `auth.ts` | `user`, `session`, `account`, `verification` (Better Auth) |
| `music.ts` | `artist`, `album`, `album_artist` (local cache of MusicBrainz data) |
| `social.ts` | `album_rating`, `artist_rating`, `review`, `follow` |

Ratings are stored as integers from 1 to 10 (half stars).

```bash
npm run db:generate -- --name <change>  # create a migration after editing the schema
npm run db:migrate                      # apply pending migrations
npm run db:studio                       # browse the data in Drizzle Studio
```

## Authentication

Authentication uses [Better Auth](https://www.better-auth.com/) with email + password.

- Email verification is optional: set `REQUIRE_EMAIL_VERIFICATION=true` to require it (it's off by default until an email provider is configured).
- Without `RESEND_API_KEY`, verification and password-reset emails are printed to the server logs (`docker compose --profile app logs -f app`).

## Production database (Supabase)

Production uses a Supabase Postgres database. Set `DATABASE_URL` to the Supabase connection string and run `npm run db:migrate`. Row Level Security is enabled on every table, so Supabase's public Data API cannot read them; the app connects as the table owner and is not affected.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[GNU AGPL-3.0](LICENSE). If you run a modified version of Lusic as a web service, you must make its source code available to its users.
