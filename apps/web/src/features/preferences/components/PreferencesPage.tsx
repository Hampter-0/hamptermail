import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { SettingsSection } from "../../../components/ui/SettingsSection.js";
import { Switch } from "../../../components/ui/Switch.js";
import { ShortcutsDialog } from "../../shortcuts/components/ShortcutsDialog.js";
import { useChangePreferences, usePreferences } from "../hooks/usePreferences.js";
import { ImageSenders } from "./ImageSenders.js";
import { PreferenceSelect } from "./PreferenceSelect.js";

export function PreferencesPage() {
  const { readingPane, groupConversations, markRead, afterMove, shortcuts, undoSend } =
    usePreferences();
  const { change, isError } = useChangePreferences();
  return (
    <div className="space-y-8">
      {isError && <Alert>Could not save that. Try again.</Alert>}
      <SettingsSection
        title="Reading mail"
        description="Only for you, on every device you sign in on."
      >
        <div className="space-y-5">
          <PreferenceSelect
            label="Open messages"
            value={readingPane}
            options={{ right: "Next to the list", off: "Instead of the list" }}
            hint="A small screen always shows one of them."
            onChange={(value) => {
              change({ readingPane: value });
            }}
          />
          <PreferenceSelect
            label="Mark a message as read"
            value={markRead}
            options={{
              now: "When you open it",
              later: "After 5 seconds",
              never: "Only when you do it yourself",
            }}
            onChange={(value) => {
              change({ markRead: value });
            }}
          />
          <PreferenceSelect
            label="After you move or delete a message"
            value={afterMove}
            options={{ list: "Go back to the list", next: "Open the next one" }}
            onChange={(value) => {
              change({ afterMove: value });
            }}
          />
          <Switch
            label="Group conversations"
            hint="Shows messages that belong together as one row."
            checked={groupConversations}
            onChange={(event) => {
              change({ groupConversations: event.target.checked });
            }}
          />
        </div>
      </SettingsSection>
      <SettingsSection
        title="Writing mail"
        description="Hold on to a message before it really goes."
      >
        <PreferenceSelect
          label="Undo sending"
          value={undoSend}
          options={{
            "0": "Send right away",
            "5": "For 5 seconds",
            "10": "For 10 seconds",
            "20": "For 20 seconds",
          }}
          onChange={(value) => {
            change({ undoSend: value });
          }}
        />
      </SettingsSection>
      <ImageSenders />
      <SettingsSection
        title="Keyboard shortcuts"
        description="Go through your mail without the mouse."
        action={
          <ShortcutsDialog
            trigger={
              <Button variant="secondary" size="sm">
                Show shortcuts
              </Button>
            }
          />
        }
      >
        <Switch
          label="Use shortcuts"
          checked={shortcuts}
          onChange={(event) => {
            change({ shortcuts: event.target.checked });
          }}
        />
      </SettingsSection>
    </div>
  );
}
