import { X } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { SettingsSection } from "../../../components/ui/SettingsSection.js";
import { useChangePreferences, usePreferences } from "../hooks/usePreferences.js";

export function ImageSenders() {
  const { imageSenders } = usePreferences();
  const { change } = useChangePreferences();
  if (imageSenders.length === 0) {
    return null;
  }
  return (
    <SettingsSection
      title="Images"
      description="Images from these senders always show. They can see when you open their mail."
    >
      <ul aria-label="Senders with images" className="divide-y divide-border">
        {imageSenders.map((sender) => (
          <li
            key={sender}
            className="flex items-center justify-between gap-4 py-2 first:pt-0 last:pb-0"
          >
            <span className="truncate text-sm">{sender}</span>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Remove ${sender}`}
              onClick={() => {
                change({ imageSenders: imageSenders.filter((other) => other !== sender) });
              }}
            >
              <X />
            </Button>
          </li>
        ))}
      </ul>
    </SettingsSection>
  );
}
