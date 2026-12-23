import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { mailKeys } from "../hooks/mail-keys.js";
import type { FolderLocation } from "../mail.api.js";

export function RefreshButton({ location }: { location: FolderLocation }) {
  const client = useQueryClient();
  const listsKey = mailKeys.lists(location);
  const isFetching = useIsFetching({ queryKey: listsKey }) > 0;

  function refresh() {
    void client.invalidateQueries({ queryKey: listsKey });
    void client.invalidateQueries({ queryKey: mailKeys.folders(location.mailboxId) });
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Check for new mail"
      disabled={isFetching}
      onClick={refresh}
    >
      <RefreshCw />
    </Button>
  );
}
