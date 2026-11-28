/** Front cover of a MusicBrainz release group, from the Cover Art Archive. */
export function coverArtUrl(releaseGroupMbid: string, size: 250 | 500 | 1200 = 250) {
  return `https://coverartarchive.org/release-group/${releaseGroupMbid}/front-${size}`;
}
