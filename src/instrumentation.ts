// Runs once when the Next.js server starts.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { checkEnv } = await import("./lib/env");
    checkEnv();

    // Node gives each IPv4/IPv6 connection attempt only 250 ms by default
    // ("happy eyeballs"). High-latency hosts such as musicbrainz.org can take
    // longer, which makes fetch fail on networks without IPv6 (e.g. Docker).
    const net = await import("node:net");
    net.setDefaultAutoSelectFamilyAttemptTimeout(2000);
  }
}
