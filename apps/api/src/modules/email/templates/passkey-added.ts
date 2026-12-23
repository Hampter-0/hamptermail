import type { Email } from "../mailer.js";
import { heading, paragraph, renderLayout, type EmailBrand } from "./layout.js";

interface PasskeyAddedEmail {
  brand: EmailBrand;
  to: string;
  name: string;
}

export function passkeyAddedEmail({ brand, to, name }: PasskeyAddedEmail): Email {
  const subject = `A passkey was added to your ${brand.name} account`;
  const notice = "A passkey was just added to your account. It can sign in without your password.";
  const warning =
    "If this wasn't you, remove it under Settings > Security, change your password and tell your admin.";
  const body = [heading(`Hi ${name},`), paragraph(notice), paragraph(warning)].join("\n");

  return {
    to,
    subject,
    html: renderLayout(brand, subject, body),
    text: `Hi ${name},\n\n${notice}\n${warning}\n`,
  };
}
