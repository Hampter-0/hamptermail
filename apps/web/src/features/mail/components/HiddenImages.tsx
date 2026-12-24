import { Button } from "../../../components/ui/Button.js";

interface HiddenImagesProps {
  onShow: () => void;
  // Missing when we don't know who sent it.
  onAlwaysShow?: () => void;
}

export function HiddenImages({ onShow, onAlwaysShow }: HiddenImagesProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-panel py-1.5 pr-1.5 pl-3 text-sm text-text-muted">
      Images are hidden, so the sender can&apos;t see that you opened this.
      <div className="ml-auto flex flex-wrap">
        <Button variant="ghost" size="sm" onClick={onShow}>
          Show images
        </Button>
        {onAlwaysShow && (
          <Button variant="ghost" size="sm" onClick={onAlwaysShow}>
            Always for this sender
          </Button>
        )}
      </div>
    </div>
  );
}
