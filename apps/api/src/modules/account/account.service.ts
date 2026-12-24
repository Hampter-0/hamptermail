import type { Account, ChangeEmailInput, SessionUser } from "@hamptermail/shared";
import type { AuthEmails } from "../auth/auth-emails.js";
import type { AccountRepository, Picture } from "./account.repository.js";
import { imageType } from "./image-type.js";
import { createPasswordTries } from "./password-tries.js";

export type ChangeEmailResult =
  "ok" | "INVALID_PASSWORD" | "TOO_MANY_TRIES" | "EMAIL_TAKEN" | "USES_EMAIL_CODES";

export interface AccountService {
  get: (user: SessionUser) => Promise<Account>;
  setName: (userId: string, name: string) => Promise<void>;
  changeEmail: (
    user: SessionUser,
    input: ChangeEmailInput,
    checkPassword: (password: string) => Promise<boolean>,
  ) => Promise<ChangeEmailResult>;
  findPicture: (userId: string) => Promise<Picture | undefined>;
  // False when it isn't a picture we know.
  setPicture: (userId: string, image: Buffer) => Promise<boolean>;
  removePicture: (userId: string) => Promise<void>;
}

interface AccountDeps {
  repository: AccountRepository;
  emails: Pick<AuthEmails, "sendEmailChanged">;
  canEmail: boolean;
}

export function createAccountService({
  repository,
  emails,
  canEmail,
}: AccountDeps): AccountService {
  const tries = createPasswordTries();

  async function twoFactorMethod({ id, twoFactorEnabled }: SessionUser) {
    if (!twoFactorEnabled) {
      return null;
    }
    if (await repository.usesApp(id)) {
      return "app";
    }
    return "email";
  }

  return {
    get: async (user) => ({ canEmail, twoFactorMethod: await twoFactorMethod(user) }),
    setName: (userId, name) => repository.setName(userId, name),
    changeEmail: async (user, { email, password }, checkPassword) => {
      if (tries.areUsedUp(user.id)) {
        return "TOO_MANY_TRIES";
      }
      if (!(await checkPassword(password))) {
        tries.addWrong(user.id);
        return "INVALID_PASSWORD";
      }
      tries.reset(user.id);
      if (email === user.email) {
        return "ok";
      }
      // One typo and the next code goes to someone else.
      if ((await twoFactorMethod(user)) === "email") {
        return "USES_EMAIL_CODES";
      }
      if (await repository.isEmailTaken(email)) {
        return "EMAIL_TAKEN";
      }
      await repository.setEmail(user.id, email);
      await emails.sendEmailChanged(user, email);
      return "ok";
    },
    findPicture: (userId) => repository.findPicture(userId),
    setPicture: async (userId, image) => {
      const type = imageType(image);
      if (!type) {
        return false;
      }
      // A new address every time, so browsers can keep the picture for long.
      const url = `/api/pictures/${userId}?v=${String(Date.now())}`;
      await repository.setPicture(userId, { type, data: image.toString("base64") }, url);
      return true;
    },
    removePicture: (userId) => repository.removePicture(userId),
  };
}
