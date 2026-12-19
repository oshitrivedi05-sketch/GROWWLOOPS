import { services } from "@/server/config";

export type Email = { to: string; subject: string; html: string; text: string };

export class EmailNotConfiguredError extends Error {
  constructor() {
    super("Email sending isn't set up yet (RESEND_API_KEY and EMAIL_FROM).");
  }
}

/** Sends through Resend's HTTP API. Throws when email isn't configured or Resend refuses. */
export async function sendEmail(email: Email) {
  if (!services().email) throw new EmailNotConfiguredError();
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [email.to], subject: email.subject, html: email.html, text: email.text }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Resend refused the email (${res.status}): ${detail.slice(0, 200)}`);
  }
}

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function resetPasswordEmail(name: string, url: string): Omit<Email, "to"> {
  const first = name.split(" ")[0] || "there";
  return {
    subject: "Reset your GrowLoop password",
    text: `Hi ${first},\n\nUse this link to choose a new GrowLoop password. It works for one hour.\n\n${url}\n\nIf you didn't ask for this, you can ignore this email.`,
    html: `<p>Hi ${escape(first)},</p><p>Use this link to choose a new GrowLoop password. It works for one hour.</p><p><a href="${escape(url)}">Reset my password</a></p><p>If you didn't ask for this, you can ignore this email.</p>`,
  };
}
