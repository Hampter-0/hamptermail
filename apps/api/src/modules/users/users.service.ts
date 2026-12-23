import type {
  Invite,
  InviteUserInput,
  ManagedUser,
  SessionUser,
  UpdateUserInput,
} from "@hamptermail/shared";
import type { UsersRepository } from "./users.repository.js";

export interface UserEmails {
  sendInvite: (user: ManagedUser, url: string, invitedBy: string) => Promise<void>;
}

export type InviteLinks = (userId: string) => Promise<string>;

export type ChangeUserResult = "ok" | "not-found" | "yourself";

export interface UsersService {
  list: () => Promise<ManagedUser[]>;
  invite: (input: InviteUserInput, invitedBy: SessionUser) => Promise<Invite | "email-taken">;
  inviteAgain: (id: string, invitedBy: SessionUser) => Promise<Invite | undefined>;
  update: (id: string, input: UpdateUserInput, actor: SessionUser) => Promise<ChangeUserResult>;
  remove: (id: string, actor: SessionUser) => Promise<ChangeUserResult>;
}

function resultOf(found: boolean): ChangeUserResult {
  if (!found) {
    return "not-found";
  }
  return "ok";
}

export function createUsersService(
  repository: UsersRepository,
  createInviteLink: InviteLinks,
  emails: UserEmails,
): UsersService {
  // The admin gets the link too, for when email isn't set up or doesn't arrive.
  async function sendInvite(user: ManagedUser, invitedBy: SessionUser): Promise<Invite> {
    const url = await createInviteLink(user.id);
    await emails.sendInvite(user, url, invitedBy.name);
    return { url };
  }

  return {
    list: () => repository.list(),
    invite: async (input, invitedBy) => {
      const user = await repository.add(input);
      if (!user) {
        return "email-taken";
      }
      return sendInvite(user, invitedBy);
    },
    // Only before they have a password: later on this link would let an admin into their account.
    inviteAgain: async (id, invitedBy) => {
      const user = await repository.find(id);
      if (!user?.pending) {
        return undefined;
      }
      return sendInvite(user, invitedBy);
    },
    // Admins can't demote or remove themselves, so there is always one left.
    update: async (id, input, actor) => {
      if (id === actor.id && input.role !== actor.role) {
        return "yourself";
      }
      return resultOf(await repository.update(id, input));
    },
    remove: async (id, actor) => {
      if (id === actor.id) {
        return "yourself";
      }
      return resultOf(await repository.remove(id));
    },
  };
}
