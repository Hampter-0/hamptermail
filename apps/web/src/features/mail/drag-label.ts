// What hangs under your mouse. Without it the browser shows the whole row.
export function setDragLabel(transfer: DataTransfer, text: string) {
  const label = document.createElement("div");
  label.textContent = text;
  label.className =
    "fixed -top-20 left-0 max-w-64 truncate rounded-lg border border-border bg-panel-raised px-3 py-1.5 text-sm text-text";
  document.body.append(label);
  transfer.setDragImage(label, -12, -8);
  // The browser takes a picture of it right after this, so then it can go.
  setTimeout(() => {
    label.remove();
  }, 0);
}
