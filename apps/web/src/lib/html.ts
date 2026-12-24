export function escapeHtml(text: string) {
  const element = document.createElement("div");
  element.textContent = text;
  return element.innerHTML;
}

// One line of plain text, for showing in a list.
export function htmlPreview(html: string) {
  const { body } = new DOMParser().parseFromString(html, "text/html");
  const lines = [...body.querySelectorAll("p, li")].map((line) => {
    for (const lineBreak of line.querySelectorAll("br")) {
      lineBreak.replaceWith(" ");
    }
    return line.textContent.trim();
  });
  return lines.filter(Boolean).join(" · ");
}
