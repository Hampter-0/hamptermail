import type { MailboxRights } from "@hamptermail/shared";

interface RightOption {
  key: keyof MailboxRights;
  label: string;
  // Ticked when you give someone access.
  usual: boolean;
}

export const rightOptions: RightOption[] = [
  { key: "canSend", label: "Send", usual: true },
  { key: "canDelete", label: "Move and delete", usual: true },
  { key: "canManageFolders", label: "Manage folders", usual: false },
  { key: "canManageSettings", label: "Change signatures and filters", usual: false },
];

export function readAccess(form: HTMLFormElement) {
  const data = new FormData(form);
  const access = data
    .getAll("userId")
    .map(String)
    .map((userId) => {
      const ticked = data.getAll(`rights-${userId}`);
      const rights = rightOptions.map(({ key }) => [key, ticked.includes(key)] as const);
      return { userId, ...Object.fromEntries(rights) };
    });
  return { access };
}
