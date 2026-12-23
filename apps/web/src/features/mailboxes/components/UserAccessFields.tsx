import type { ManagedUser, MailboxRights } from "@hamptermail/shared";
import { useState } from "react";
import { Checkbox } from "../../../components/ui/Checkbox.js";
import { Switch } from "../../../components/ui/Switch.js";
import { rightOptions } from "../mailbox-rights.js";

interface UserAccessFieldsProps {
  user: ManagedUser;
  // What they can do now, if they have access.
  rights?: MailboxRights;
}

export function UserAccessFields({ user, rights }: UserAccessFieldsProps) {
  const [hasAccess, setHasAccess] = useState(rights !== undefined);

  return (
    <fieldset className="space-y-3 py-3 first:pt-0 last:pb-0">
      <legend className="sr-only">{user.name}</legend>
      <Switch
        name="userId"
        value={user.id}
        label={user.name}
        hint={user.email}
        checked={hasAccess}
        onChange={(event) => {
          setHasAccess(event.target.checked);
        }}
      />
      {hasAccess && (
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-text-muted">
          {rightOptions.map(({ key, label, usual }) => (
            <Checkbox
              key={key}
              name={`rights-${user.id}`}
              value={key}
              label={label}
              defaultChecked={rights?.[key] ?? usual}
            />
          ))}
        </div>
      )}
    </fieldset>
  );
}
