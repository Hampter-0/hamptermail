export function isNewer(version: string, current: string) {
  const ours = current.split(".").map(Number);
  const theirs = version.split(".").map(Number);
  for (const [index, part] of theirs.entries()) {
    const own = ours[index] ?? 0;
    if (part !== own) {
      return part > own;
    }
  }
  return false;
}
