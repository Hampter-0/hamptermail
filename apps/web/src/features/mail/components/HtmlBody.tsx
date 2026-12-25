import { useMemo, useState } from "react";
import { cleanHtml } from "../clean-html.js";
import { useImageSender } from "../hooks/useImageSender.js";
import { HiddenImages } from "./HiddenImages.js";
import { HtmlFrame } from "./HtmlFrame.js";

interface HtmlBodyProps {
  html: string;
  sender?: string;
  // Hears that you want to see them this time.
  onShowImages?: () => void;
}

export function HtmlBody({ html, sender, onShowImages }: HtmlBodyProps) {
  const { isTrusted, trust } = useImageSender(sender);
  const [wantsImages, setWantsImages] = useState(false);
  const showImages = wantsImages || isTrusted;
  const clean = useMemo(() => cleanHtml(html, showImages), [html, showImages]);
  let onAlwaysShow: (() => void) | undefined;
  if (sender) {
    onAlwaysShow = trust;
  }

  return (
    <div className="space-y-3">
      {clean.hasRemoteImages && !showImages && (
        <HiddenImages
          onShow={() => {
            setWantsImages(true);
            onShowImages?.();
          }}
          onAlwaysShow={onAlwaysShow}
        />
      )}
      <HtmlFrame document={clean.document} />
    </div>
  );
}
