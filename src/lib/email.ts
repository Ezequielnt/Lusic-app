import "server-only";

type Email = {
  to: string;
  subject: string;
  text: string;
};

/**
 * Sends a transactional email through Resend (https://resend.com).
 * When RESEND_API_KEY is not set (local development), the email is printed
 * to the server console instead, so links can be opened from the logs.
 */
export async function sendEmail({ to, subject, text }: Email): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.info(
      `\n[email] To: ${to}\n[email] Subject: ${subject}\n[email] ----\n${text}\n[email] ----\n`,
    );
    return;
  }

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
    console.error(`[email] Failed to send "${subject}": ${response.status} ${await response.text()}`);
  }
}
