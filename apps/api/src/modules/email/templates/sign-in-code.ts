import type { Email } from "../mailer.js";
import { heading, paragraph, renderLayout, type EmailBrand } from "./layout.js";

interface SignInCodeEmail {
  brand: EmailBrand;
  to: string;
  name: string;
  code: string;
  expiresInMinutes: number;
}

export function signInCodeEmail({
  brand,
  to,
  name,
  code,
  expiresInMinutes,
}: SignInCodeEmail): Email {
  const subject = `${code} is your ${brand.name} code`;
  const expiry = `It works for ${String(expiresInMinutes)} minutes. Never share it with anyone.`;
  const warning =
    "If you didn't try to sign in, someone else knows your password. Change it right away.";
  const body = [
    heading(`Hi ${name},`),
    paragraph("Enter this code to continue:"),
    `<p style="margin:0 0 16px;font-size:28px;font-weight:600;letter-spacing:6px;">${code}</p>`,
    paragraph(expiry),
    paragraph(warning),
  ].join("\n");

  return {
    to,
    subject,
    html: renderLayout(brand, subject, body),
    text: `Hi ${name},\n\nEnter this code to continue: ${code}\n\n${expiry}\n${warning}\n`,
  };
}
