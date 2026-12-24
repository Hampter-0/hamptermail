import type { SessionUser } from "@hamptermail/shared";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { LogOut, Settings } from "lucide-react";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Avatar } from "../../../components/ui/Avatar.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { signOut } from "../session.api.js";

export function UserMenu({ user }: { user: SessionUser }) {
  const navigate = useNavigate();
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  async function handleSignOut() {
    setFailed(false);
    try {
      await signOut();
      await navigate({ to: "/login" });
      // Or the next person to sign in here briefly sees your mailboxes.
      router.clearCache();
    } catch {
      setFailed(true);
    }
  }

  return (
    <div className="space-y-2">
      {failed && <Alert>Could not sign out. Try again.</Alert>}
      <DropdownMenu
        header={
          <>
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-text-muted">{user.email}</p>
          </>
        }
        items={[
          {
            label: "Settings",
            icon: <Settings />,
            onSelect: () => void navigate({ to: "/settings" }),
          },
          { label: "Sign out", icon: <LogOut />, onSelect: () => void handleSignOut() },
        ]}
        trigger={
          <button
            type="button"
            aria-label="Account menu"
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors hover:bg-panel-raised"
          >
            <Avatar name={user.name} image={user.image} />
            <span className="truncate text-sm font-medium">{user.name}</span>
          </button>
        }
      />
    </div>
  );
}
