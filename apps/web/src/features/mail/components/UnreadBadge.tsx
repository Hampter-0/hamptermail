export function UnreadBadge({ count }: { count: number }) {
  if (count === 0) {
    return null;
  }
  let shown = String(count);
  if (count > 99) {
    shown = "99+";
  }
  return (
    <span
      aria-label={`${String(count)} unread`}
      className="ml-auto rounded-full bg-accent px-1.5 text-xs/5 font-medium text-white tabular-nums"
    >
      {shown}
    </span>
  );
}
