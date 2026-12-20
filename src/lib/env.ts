/**
 * Checks the server environment once at startup (called from instrumentation.ts).
 * Missing required values stop a production server from starting, instead of
 * failing later on the first request that needs them. See .env.example.
 */
export function checkEnv() {
  const env = process.env;
  const production = env.NODE_ENV === "production";
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!env.DATABASE_URL) {
    errors.push("DATABASE_URL is not set.");
  } else if (production && !env.DATABASE_CA_CERT && !/@(localhost|127\.0\.0\.1|db)[:/]/.test(env.DATABASE_URL)) {
    warnings.push("DATABASE_CA_CERT is not set: the database connection is not verified with Supabase's certificate.");
  }

  if (!env.BETTER_AUTH_SECRET) {
    (production ? errors : warnings).push("BETTER_AUTH_SECRET is not set.");
  } else if (env.BETTER_AUTH_SECRET.length < 32) {
    (production ? errors : warnings).push("BETTER_AUTH_SECRET should be at least 32 characters.");
  }

  if (!env.BETTER_AUTH_URL) {
    (production ? errors : warnings).push("BETTER_AUTH_URL is not set.");
  } else if (production && !env.BETTER_AUTH_URL.startsWith("https://")) {
    warnings.push("BETTER_AUTH_URL does not use https.");
  }

  const smtp = Boolean(env.SMTP_USER && env.SMTP_PASSWORD);
  const canEmail = smtp || Boolean(env.RESEND_API_KEY);
  if (Boolean(env.SMTP_USER) !== Boolean(env.SMTP_PASSWORD)) {
    warnings.push("Set both SMTP_USER and SMTP_PASSWORD to send email over SMTP.");
  }
  if (env.REQUIRE_EMAIL_VERIFICATION === "true" && !canEmail) {
    errors.push("REQUIRE_EMAIL_VERIFICATION is on but no email provider is set (SMTP or Resend), so nobody could verify.");
  }
  if (production && !canEmail) {
    warnings.push("No email provider is set (SMTP or Resend): emails (password resets) are only printed to the logs.");
  }
  if (!smtp && env.RESEND_API_KEY && !env.EMAIL_FROM) {
    warnings.push("EMAIL_FROM is not set: using Resend's test sender, which only delivers to your own address.");
  }

  for (const warning of warnings) console.warn(`[env] ${warning}`);
  if (errors.length > 0) {
    const message = `Invalid environment:\n${errors.map((e) => `  - ${e}`).join("\n")}`;
    if (production) throw new Error(message);
    console.error(`[env] ${message}`);
  }
}
