import type { MailFilters } from "@hamptermail/shared";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Card } from "../../../components/ui/Card.js";
import { Switch } from "../../../components/ui/Switch.js";
import type { FilterChanges } from "../hooks/useMailFilters.js";
import { useSaving } from "../hooks/useSaving.js";

interface OtherScriptNoticeProps {
  current: MailFilters;
  save: (changes: FilterChanges) => Promise<void>;
}

// For mailboxes that already had filters, from Roundcube for example.
export function OtherScriptNotice({ current, save }: OtherScriptNoticeProps) {
  const { pending, failure, run } = useSaving();
  const { otherScript, running, filters, autoReply } = current;
  const stopped = !running && (filters.length > 0 || autoReply.enabled);
  if (!otherScript && !stopped) {
    return null;
  }

  return (
    <Card className="space-y-3">
      {stopped && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm">Another app turned off what you set here.</p>
          <Button
            size="sm"
            disabled={pending}
            onClick={() => {
              run(() => save({}));
            }}
          >
            Turn on again
          </Button>
        </div>
      )}
      {otherScript && !stopped && (
        <Switch
          label="Keep the filters from another app"
          hint={`This mailbox already had filters, called "${otherScript.name}". They run after the ones here.`}
          checked={otherScript.enabled}
          disabled={pending}
          onChange={(event) => {
            const keepOtherScript = event.target.checked;
            run(() => save({ keepOtherScript }));
          }}
        />
      )}
      {failure && <Alert>{failure}</Alert>}
    </Card>
  );
}
