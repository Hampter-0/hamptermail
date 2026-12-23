import { useMemo, useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { cleanHtml } from "../clean-html.js";
import { HtmlFrame } from "./HtmlFrame.js";

export function HtmlBody({ html }: { html: string }) {
  const [showImages, setShowImages] = useState(false);
  const clean = useMemo(() => cleanHtml(html, showImages), [html, showImages]);

  return (
    <div className="space-y-3">
      {clean.hasRemoteImages && !showImages && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-panel py-1.5 pr-1.5 pl-3 text-sm text-text-muted">
          Images are hidden, so the sender can&apos;t see that you opened this.
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setShowImages(true);
            }}
          >
            Show images
          </Button>
        </div>
      )}
      <HtmlFrame document={clean.document} />
    </div>
  );
}
