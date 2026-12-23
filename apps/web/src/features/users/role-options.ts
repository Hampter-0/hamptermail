import type { Role } from "@hamptermail/shared";

export const roleOptions: { value: Role; label: string }[] = [
  { value: "user", label: "User: only the mailboxes you give them" },
  { value: "admin", label: "Admin: also manages users, mailboxes and domains" },
];
