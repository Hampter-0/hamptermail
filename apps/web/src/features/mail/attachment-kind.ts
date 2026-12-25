import type { Attachment } from "@hamptermail/shared";

export type PreviewKind = "image" | "pdf" | "text";

// What every browser can draw. Inside an image nothing can run, not even in an svg.
const IMAGE = /^image\/(png|jpe?g|gif|webp|avif|bmp|svg\+xml)$/i;
const TEXT_NAME = /\.(txt|csv|log|md|json)$/i;
const MAX_TEXT_BYTES = 1_000_000;

// How we can show it here. Undefined when you have to download it.
export function previewKind({ name, type, size }: Attachment): PreviewKind | undefined {
  if (IMAGE.test(type)) {
    return "image";
  }
  if (type === "application/pdf" || /\.pdf$/i.test(name)) {
    // Phones often have no pdf reader in the browser.
    if (navigator.pdfViewerEnabled) {
      return "pdf";
    }
    return undefined;
  }
  if (size <= MAX_TEXT_BYTES && (type === "text/plain" || TEXT_NAME.test(name))) {
    return "text";
  }
  return undefined;
}
