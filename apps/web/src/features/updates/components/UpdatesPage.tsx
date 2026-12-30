import type { UpdateStatus } from "@hamptermail/shared";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { SettingsSection } from "../../../components/ui/SettingsSection.js";
import { useCheckForUpdates, useUpdateStatus } from "../hooks/useUpdates.js";
import { UpdateSummary } from "./UpdateSummary.js";

function howYouHear({ isAutomatic, canEmail }: UpdateStatus) {
  if (!isAutomatic) {
    return "Looking for updates by itself is turned off on your server.";
  }
  if (!canEmail) {
    return "Your server looks a few times a day. Set up system emails to get an email too.";
  }
  return "Your server looks a few times a day, and emails every admin once about a new version.";
}

function lastChecked({ checkedAt }: UpdateStatus) {
  if (!checkedAt) {
    return "";
  }
  return ` Last checked ${new Date(checkedAt).toLocaleString()}.`;
}

export function UpdatesPage() {
  const { data: status, isError } = useUpdateStatus();
  const check = useCheckForUpdates();

  if (isError) {
    return <Alert>Could not load this. Try again later.</Alert>;
  }
  if (!status) {
    return null;
  }
  return (
    <SettingsSection
      title="Updates"
      description={`This server runs version ${status.current}.`}
      action={
        <Button
          size="sm"
          variant="secondary"
          disabled={check.isPending}
          onClick={() => {
            check.mutate();
          }}
        >
          Check now
        </Button>
      }
    >
      <div className="space-y-4">
        {check.isError && <Alert>{check.error.message}</Alert>}
        <UpdateSummary status={status} />
        <p className="text-xs text-text-muted">
          {howYouHear(status)}
          {lastChecked(status)}
        </p>
      </div>
    </SettingsSection>
  );
}
