import { CopyField } from "../../../components/ui/CopyField.js";

export function InviteLink({ email, url }: { email: string; url: string }) {
  return (
    <div className="space-y-4 text-sm">
      <p>
        We sent an invite to {email}. If it doesn't arrive, send them this link yourself. It works
        once, for 7 days.
      </p>
      <CopyField label="Invite link" value={url} />
    </div>
  );
}
