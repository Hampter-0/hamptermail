import type { ManagedUser } from "@hamptermail/shared";
import { Avatar } from "../../../components/ui/Avatar.js";
import { Badge } from "../../../components/ui/Badge.js";
import { Button } from "../../../components/ui/Button.js";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog.js";
import { ListRow } from "../../../components/ui/ListRow.js";
import { removeUser } from "../users.api.js";
import { EditUserDialog } from "./EditUserDialog.js";
import { InviteAgainButton } from "./InviteAgainButton.js";

function UserBadges({ user, isYou }: { user: ManagedUser; isYou: boolean }) {
  return (
    <>
      {isYou && <Badge>You</Badge>}
      {user.role === "admin" && <Badge tone="accent">Admin</Badge>}
      {user.pending && <Badge>Invited</Badge>}
      {user.twoFactorEnabled && <Badge tone="success">2FA</Badge>}
    </>
  );
}

export function UserRow({ user, isYou }: { user: ManagedUser; isYou: boolean }) {
  return (
    <ListRow
      title={user.name}
      description={user.email}
      icon={<Avatar name={user.name} image={user.image} size="md" />}
      badges={<UserBadges user={user} isYou={isYou} />}
      actions={
        <>
          {user.pending && <InviteAgainButton user={user} />}
          <EditUserDialog user={user} isYou={isYou} />
          {!isYou && (
            <ConfirmDialog
              title={`Remove ${user.name}?`}
              description="They are signed out right away and lose access to every mailbox. The mailboxes stay."
              submitLabel="Remove user"
              onConfirm={() => removeUser(user.id)}
              trigger={
                <Button variant="ghost" size="sm" aria-label={`Remove ${user.name}`}>
                  Remove
                </Button>
              }
            />
          )}
        </>
      }
    />
  );
}
