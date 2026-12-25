import { useMemo, useState } from "react";
import { cleanHtml } from "../clean-html.js";
import { useImageSender } from "../hooks/useImageSender.js";
import { HiddenImages } from "./HiddenImages.js";
import { HtmlFrame } from "./HtmlFrame.js";

export function HtmlBody({ html, sender }: { html: string; sender?: string }) {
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
          }}
          onAlwaysShow={onAlwaysShow}
        />
      )}
      <HtmlFrame document={clean.document} />
    </div>
  );
}
