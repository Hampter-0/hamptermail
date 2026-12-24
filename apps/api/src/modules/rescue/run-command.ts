import type { RescueRepository, RescueUser } from "./rescue.repository.js";

interface RescueDeps {
  repository: RescueRepository;
  createPasswordLink: (userId: string) => Promise<string>;
}

export interface CommandResult {
  ok: boolean;
  text: string;
}

export const HELP = `Get back into Hamptermail.

  users                    Show everyone, and who uses two-step verification
  reset-password <email>   Get a link to choose a new password
  disable-2fa <email>      Turn off two-step verification
  reset <email>            Both of these, and remove passkeys and sign out everywhere
  make-admin <email>       Make someone an admin

Mailboxes, mail and settings are never touched.`;

function userLine({ email, name, role, twoFactorEnabled }: RescueUser) {
  const details: string[] = [role];
  if (twoFactorEnabled) {
    details.push("2FA on");
  }
  return `${email}  ${name} (${details.join(", ")})`;
}

export function createCommands({ repository, createPasswordLink }: RescueDeps) {
  async function passwordLink({ id }: RescueUser) {
    return `Choose a new password here within an hour:\n${await createPasswordLink(id)}`;
  }

  const forUser: Record<string, ((user: RescueUser) => Promise<string>) | undefined> = {
    "reset-password": passwordLink,
    "disable-2fa": async (user) => {
      await repository.disableTwoFactor(user.id);
      return `Two-step verification is off for ${user.email}.`;
    },
    reset: async (user) => {
      await repository.clearSignIn(user.id);
      return `Two-step verification is off, passkeys are gone and ${user.email} is signed out everywhere.\n${await passwordLink(user)}`;
    },
    "make-admin": async (user) => {
      await repository.makeAdmin(user.id);
      return `${user.email} is an admin now.`;
    },
  };

  async function listUsers(): Promise<CommandResult> {
    const users = await repository.list();
    if (users.length === 0) {
      return { ok: true, text: "Nobody yet. Open Hamptermail in your browser to set it up." };
    }
    return { ok: true, text: users.map(userLine).join("\n") };
  }

  return async ([name = "help", email]: string[]): Promise<CommandResult> => {
    if (["help", "--help", "-h"].includes(name)) {
      return { ok: true, text: HELP };
    }
    if (name === "users") {
      return listUsers();
    }
    const run = forUser[name];
    if (!run) {
      return { ok: false, text: `There's no command "${name}".\n\n${HELP}` };
    }
    if (!email) {
      return { ok: false, text: `Whose? Use: hamptermail ${name} you@example.com` };
    }
    const user = await repository.find(email.trim().toLowerCase());
    if (!user) {
      return {
        ok: false,
        text: `Nobody signs in with ${email}. "hamptermail users" shows who does.`,
      };
    }
    return { ok: true, text: await run(user) };
  };
}
