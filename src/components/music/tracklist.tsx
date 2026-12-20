import type { Track, TrackRatingSummary } from "@/lib/music/tracks";
import { formatLength } from "@/lib/music/tracks";
import { RateControl } from "@/components/ratings/rate-control";
import { StarIcon } from "@/components/ratings/star-icon";
import { LikeButton } from "@/components/social/like-button";
import { TopTrackButton } from "@/components/ratings/top-tracks";

/** The album's songs, each with its community average and (when signed in) the user's stars. */
export function Tracklist({
  tracks,
  ratings,
  myScores,
  likedIds,
  topRanks,
  signInHref,
}: {
  tracks: Track[];
  ratings: TrackRatingSummary;
  /** null when signed out. */
  myScores: Map<string, number> | null;
  /** Ids of the songs the viewer likes. */
  likedIds: Set<string>;
  /** trackId -> place (1–3) in the viewer's top 3. null when signed out. */
  topRanks: Map<string, number> | null;
  /** Set when signed out: the heart links here. */
  signInHref?: string;
}) {
  const signedIn = myScores !== null;
  const multiDisc = tracks.some((t) => t.disc > 1);
  const topFull = (topRanks?.size ?? 0) >= 3;

  return (
    <ol className="flex flex-col">
      {tracks.map((t, i) => {
        const community = ratings.byTrack.get(t.id);
        const length = formatLength(t.lengthMs);
        const newDisc = multiDisc && (i === 0 || tracks[i - 1].disc !== t.disc);
        return (
          <li key={t.id} className="flex flex-col">
            {newDisc && (
              <p className="pt-4 pb-1 text-xs font-semibold uppercase tracking-wide text-muted first:pt-0">
                Disc {t.disc}
              </p>
            )}
            <div className="flex items-center gap-2 border-b border-line py-2.5 last:border-b-0 sm:gap-3">
              <span className="w-6 shrink-0 text-right text-sm text-muted tabular-nums">{t.number}</span>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium" title={t.title}>
                  {t.title}
                </span>
                <span className="flex items-center gap-2 text-xs text-muted tabular-nums">
                  {length && <span>{length}</span>}
                  {community && (
                    <span
                      className="flex items-center gap-0.5"
                      title={`${community.count} rating${community.count === 1 ? "" : "s"}`}
                    >
                      <StarIcon fill={1} className="size-3" />
                      {(community.average / 2).toFixed(1)}
                      <span className="sr-only">
                        average from {community.count} rating{community.count === 1 ? "" : "s"}
                      </span>
                    </span>
                  )}
                </span>
              </div>
              {topRanks && (
                <TopTrackButton trackId={t.id} title={t.title} rank={topRanks.get(t.id) ?? null} full={topFull} />
              )}
              <LikeButton
                target="track"
                id={t.id}
                label={t.title}
                likes={{ liked: likedIds.has(t.id), canLike: signedIn, signedIn }}
                signInHref={signInHref}
              />
              {myScores && (
                <RateControl
                  compact
                  target="track"
                  targetId={t.id}
                  initialScore={myScores.get(t.id) ?? null}
                  label={`Rate ${t.title}`}
                />
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
