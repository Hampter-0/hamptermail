import { Mail, MailOpen } from "lucide-react";
import { IconButton } from "../../../components/ui/IconButton.js";

interface ReadToggleProps {
  hasUnread: boolean;
  onChange: (seen: boolean) => void;
}

export function ReadToggle({ hasUnread, onChange }: ReadToggleProps) {
  if (hasUnread) {
    return (
      <IconButton
        label="Mark as read"
        icon={<MailOpen />}
        data-shortcut="u"
        onClick={() => {
          onChange(true);
        }}
      />
    );
  }
  return (
    <IconButton
      label="Mark as unread"
      icon={<Mail />}
      data-shortcut="u"
      onClick={() => {
        onChange(false);
      }}
    />
  );
}
