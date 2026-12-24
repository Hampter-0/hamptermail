import type { Email } from "../mailer.js";
import { escapeHtml } from "./escape.js";
import { heading, paragraph, renderLayout, type EmailBrand } from "./layout.js";

interface EmailChangedEmail {
  brand: EmailBrand;
  // The old address, so the owner notices when it wasn't them.
  to: string;
  name: string;
  newAddress: string;
}

export function emailChangedEmail({ brand, to, name, newAddress }: EmailChangedEmail): Email {
  const subject = `Your ${brand.name} email address was changed`;
  const warning = "If this wasn't you, tell your admin right away.";
  const body = [
    heading(`Hi ${name},`),
    paragraph(`From now on you sign in with ${escapeHtml(newAddress)}.`),
    paragraph(warning),
  ].join("\n");

  return {
    to,
    subject,
    html: renderLayout(brand, subject, body),
    text: `Hi ${name},\n\nFrom now on you sign in with ${newAddress}.\n${warning}\n`,
  };
}
