import { Copy, Download } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { downloadFile } from "../../../lib/download.js";

interface BackupCodesListProps {
  codes: string[];
  onDone: () => void;
}

export function BackupCodesList({ codes, onDone }: BackupCodesListProps) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-text-muted">
        Save these somewhere safe, like a password manager. Each code signs you in once if you lose
        your phone. You won't see them again.
      </p>
      <ul
        aria-label="Backup codes"
        className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-panel-raised p-4 font-mono text-sm"
      >
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          onClick={() => void navigator.clipboard.writeText(codes.join("\n"))}
        >
          <Copy /> Copy
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            downloadFile("backup-codes.txt", "text/plain", `${codes.join("\n")}\n`);
          }}
        >
          <Download /> Download
        </Button>
        <Button className="ml-auto" onClick={onDone}>
          I saved them
        </Button>
      </div>
    </div>
  );
}
