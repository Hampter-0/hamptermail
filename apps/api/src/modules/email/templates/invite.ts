import type { Email } from "../mailer.js";
import { escapeHtml } from "./escape.js";
import { button, heading, paragraph, renderLayout, subcopy, type EmailBrand } from "./layout.js";

interface InviteEmail {
  brand: EmailBrand;
  to: string;
  name: string;
  invitedBy: string;
  url: string;
  expiresInDays: number;
}

export function inviteEmail({
  brand,
  to,
  name,
  invitedBy,
  url,
  expiresInDays,
}: InviteEmail): Email {
  const subject = `You're invited to ${brand.name}`;
  const intro = `${invitedBy} made you an account on ${brand.name}. Choose a password to start using it.`;
  const expiry = `This link works once and expires in ${String(expiresInDays)} days.`;
  const link = escapeHtml(url);
  const body = [
    heading(`Hi ${name},`),
    paragraph(escapeHtml(intro)),
    button("Choose a password", url),
    paragraph(expiry),
    subcopy(
      `If the button doesn't work, copy this link into your browser:<br><a href="${link}" style="color:#0284c7;">${link}</a>`,
    ),
  ].join("\n");

  return {
    to,
    subject,
    html: renderLayout(brand, subject, body),
    text: `Hi ${name},\n\n${intro}\n${url}\n\n${expiry}\n`,
  };
}
