import { useTextFile } from "../hooks/useAttachmentFile.js";
import { PreviewStatus } from "./PreviewStatus.js";

export function TextPreview({ url }: { url: string }) {
  const { data: text, isError } = useTextFile(url);
  if (text === undefined) {
    return <PreviewStatus isError={isError} />;
  }
  return (
    <pre className="min-h-0 flex-1 overflow-auto rounded-lg border border-border bg-bg p-4 font-mono text-xs/5 wrap-anywhere whitespace-pre-wrap">
      {text}
    </pre>
  );
}
