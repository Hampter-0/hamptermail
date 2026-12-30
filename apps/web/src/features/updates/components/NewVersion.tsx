import { releaseNotesUrl, UPDATE_COMMAND } from "@hamptermail/shared";
import { CopyCommandButton } from "./CopyCommandButton.js";

export function NewVersion({ version }: { version: string }) {
  return (
    <div className="space-y-4">
      <div>
        <p className="font-medium">Version {version} is available</p>
        <a
          href={releaseNotesUrl(version)}
          target="_blank"
          rel="noreferrer"
          className="text-sm text-accent-soft hover:underline"
        >
          See what's new
        </a>
      </div>
      <p className="text-sm text-text-muted">
        Run this on your server, in the folder with your docker-compose.yml. It saves a copy of the
        database first, as backup.sql.
      </p>
      <pre className="rounded-lg border border-border bg-panel-raised p-3 font-mono text-xs break-words whitespace-pre-wrap select-all">
        {UPDATE_COMMAND}
      </pre>
      <CopyCommandButton />
    </div>
  );
}
