import type { ManagedUser } from "@hamptermail/shared";
import { List } from "../../../components/ui/List.js";
import { SettingsSection } from "../../../components/ui/SettingsSection.js";
import { InviteUserDialog } from "./InviteUserDialog.js";
import { UserRow } from "./UserRow.js";

export function UsersPage({ users, ownId }: { users: ManagedUser[]; ownId: string }) {
  return (
    <SettingsSection
      title="Users"
      description="Everyone who can sign in to Hamptermail."
      action={<InviteUserDialog />}
    >
      <List label="Users" empty="No users yet.">
        {users.map((user) => (
          <UserRow key={user.id} user={user} isYou={user.id === ownId} />
        ))}
      </List>
    </SettingsSection>
  );
}
