import { APP_NAME } from "@hamptermail/shared";
import type { Env } from "../../config/env.js";
import type { EmailBrand } from "./templates/layout.js";

export function emailBrand({ APP_URL }: Env): EmailBrand {
  return { name: APP_NAME, appUrl: APP_URL, logoUrl: `${APP_URL}/email-logo.png` };
}
