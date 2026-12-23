// Anything a browser would run or render as a page is sent as a plain download.
function safeType(type: string) {
  if (/^image\/[\w.+-]+$/.test(type)) {
    return type;
  }
  return "application/octet-stream";
}

function encodeFileName(name: string) {
  // Half an emoji would make encodeURIComponent throw, and a Buffer replaces it.
  const wellFormed = Buffer.from(name).toString();
  return encodeURIComponent(wellFormed).replace(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

// Attachments come from strangers but are served from our own address, so be strict.
export function attachmentHeaders({ name, type }: { name: string; type: string }) {
  return {
    "content-type": safeType(type),
    "content-disposition": `attachment; filename*=UTF-8''${encodeFileName(name)}`,
    "content-security-policy": "sandbox; default-src 'none'",
    "x-content-type-options": "nosniff",
    "cache-control": "private, no-store",
  };
}
