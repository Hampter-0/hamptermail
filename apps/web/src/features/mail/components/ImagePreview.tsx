import { useState } from "react";
import { PreviewStatus } from "./PreviewStatus.js";

export function ImagePreview({ url, name }: { url: string; name: string }) {
  const [isBroken, setIsBroken] = useState(false);
  if (isBroken) {
    return <PreviewStatus isError />;
  }
  return (
    <div className="flex min-h-0 flex-1 items-center justify-center">
      <img
        src={url}
        alt={name}
        className="max-h-full max-w-full rounded-lg object-contain"
        onError={() => {
          setIsBroken(true);
        }}
      />
    </div>
  );
}
