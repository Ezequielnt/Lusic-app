import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins/username";
import { db, schema } from "@/db";
import { sendEmail } from "./email";

// Email verification is off until a real email provider is set up (see .env.example).
const requireEmailVerification = process.env.REQUIRE_EMAIL_VERIFICATION === "true";

export const auth = betterAuth({
  appName: "Lusic",
  // BETTER_AUTH_SECRET and BETTER_AUTH_URL are read from the environment.
  database: drizzleAdapter(db, { provider: "pg", schema }),
  telemetry: { enabled: false },

  // Per-IP limits on the auth endpoints, kept in Postgres (rate_limit table) so they
  // hold across serverless instances. Server Actions use src/lib/rate-limit.ts.
  rateLimit: {
    enabled: process.env.NODE_ENV === "production",
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/*": { window: 300, max: 10 },
      "/sign-up/*": { window: 3600, max: 5 },
      "/is-username-available": { window: 60, max: 30 },
    },
  },

  emailAndPassword: {
    enabled: true,
    requireEmailVerification,
    minPasswordLength: 8,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      // Not awaited, so response times don't reveal whether an account exists.
      void sendEmail({
        to: user.email,
        subject: "Reset your Lusic password",
        text: `Hi ${user.name},\n\nOpen this link to choose a new password:\n${url}\n\nIf you didn't request this, you can ignore this email.`,
      });
    },
  },

  emailVerification: {
    sendOnSignUp: requireEmailVerification,
    sendOnSignIn: requireEmailVerification,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      void sendEmail({
        to: user.email,
        subject: "Verify your Lusic email",
        text: `Hi ${user.name},\n\nWelcome to Lusic! Open this link to verify your email:\n${url}`,
      });
    },
  },

  user: {
    // Deleting needs the current password (checked in deleteAccount). Everything the
    // user owns cascades from the user row.
    deleteUser: { enabled: true },
  },

  plugins: [
    username({ displayUsername: false }),
    // Must be the last plugin: lets Server Actions set auth cookies.
    nextCookies(),
  ],
});
