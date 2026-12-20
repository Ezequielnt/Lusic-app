import "server-only";
import { waitUntil } from "@vercel/functions";
import nodemailer from "nodemailer";

type Email = {
  to: string;
  subject: string;
  text: string;
};

/**
 * Sends a transactional email through the first configured provider:
 *
 * 1. SMTP (SMTP_USER + SMTP_PASSWORD; Gmail by default, with an app password).
 * 2. Resend (RESEND_API_KEY), once Lusic has its own verified domain.
 * 3. Neither (local development): the email is printed to the server console, so
 *    links can be opened from the logs.
 *
 * Errors are logged, never thrown: callers don't wait on it (see `queueEmail`).
 */
export async function sendEmail(email: Email): Promise<void> {
  try {
    if (process.env.SMTP_USER && process.env.SMTP_PASSWORD) {
      await sendWithSmtp(email);
    } else if (process.env.RESEND_API_KEY) {
      await sendWithResend(email, process.env.RESEND_API_KEY);
    } else {
      console.info(
        `\n[email] To: ${email.to}\n[email] Subject: ${email.subject}\n[email] ----\n${email.text}\n[email] ----\n`,
      );
    }
  } catch (error) {
    console.error(`[email] Failed to send "${email.subject}":`, error instanceof Error ? error.message : error);
  }
}

/**
 * Sends an email without delaying the response (so response times don't reveal
 * whether an account exists), while keeping a serverless instance alive until it
 * has gone out.
 */
export function queueEmail(email: Email) {
  waitUntil(sendEmail(email));
}

async function sendWithSmtp({ to, subject, text }: Email) {
  const user = process.env.SMTP_USER!;
  const port = Number(process.env.SMTP_PORT || 465);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port,
    secure: port === 465, // 465: TLS from the start; 587: STARTTLS
    auth: { user, pass: process.env.SMTP_PASSWORD },
  });
  await transport.sendMail({
    from: process.env.EMAIL_FROM || `Lusic <${user}>`,
    to,
    subject,
    text,
  });
}

async function sendWithResend({ to, subject, text }: Email, apiKey: string) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "Lusic <onboarding@resend.dev>",
      to,
      subject,
      text,
    }),
  });
  if (!response.ok) {
    throw new Error(`Resend answered ${response.status}: ${await response.text()}`);
  }
}
