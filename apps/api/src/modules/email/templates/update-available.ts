import { releaseNotesUrl, UPDATE_COMMAND } from "@hamptermail/shared";
import type { Email } from "../mailer.js";
import { escapeHtml } from "./escape.js";
import {
  button,
  codeBlock,
  heading,
  paragraph,
  renderLayout,
  subcopy,
  type EmailBrand,
} from "./layout.js";

interface UpdateAvailableEmail {
  brand: EmailBrand;
  to: string;
  name: string;
  current: string;
  version: string;
}

export function updateAvailableEmail(input: UpdateAvailableEmail): Email {
  const { brand, to, name, current, version } = input;
  const subject = `${brand.name} ${version} is available`;
  const intro = `There is a new version of ${brand.name}: ${version}. Your server runs ${current}.`;
  const how = "To update, run this on your server, in the folder with your docker-compose.yml:";
  const settingsUrl = `${brand.appUrl}/settings/updates`;
  const notes = releaseNotesUrl(version);
  const body = [
    heading(`Hi ${name},`),
    paragraph(escapeHtml(intro)),
    paragraph(how),
    codeBlock(UPDATE_COMMAND),
    button("Copy the command", settingsUrl),
    subcopy(`What's new: <a href="${notes}" style="color:#7c5cff;">${notes}</a>`),
  ].join("\n");

  return {
    to,
    subject,
    html: renderLayout(brand, subject, body),
    text: `Hi ${name},\n\n${intro}\n\n${how}\n\n${UPDATE_COMMAND}\n\nCopy it from: ${settingsUrl}\nWhat's new: ${notes}\n`,
  };
}
