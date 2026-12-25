export function PreviewStatus({ isError }: { isError: boolean }) {
  let text = "Loading…";
  if (isError) {
    text = "Could not show this file. Try downloading it.";
  }
  return <p className="flex-1 py-16 text-center text-sm text-text-muted">{text}</p>;
}
