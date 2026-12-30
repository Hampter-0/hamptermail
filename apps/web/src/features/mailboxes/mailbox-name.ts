import type { MyMailbox } from "@hamptermail/shared";

type Named = Pick<MyMailbox, "address" | "displayName">;

// Two domains can both have a "Noreply", and then only the address tells them apart.
export function mailboxName({ address, displayName }: Named, all: Named[]) {
  const isShared = all.some(
    (other) => other.address !== address && other.displayName === displayName,
  );
  if (isShared) {
    return address;
  }
  return displayName;
}

export function groupByDomain<T extends Named>(mailboxes: T[]) {
  const groups = new Map<string, T[]>();
  for (const mailbox of mailboxes) {
    const domain = mailbox.address.split("@").at(-1) ?? "";
    groups.set(domain, [...(groups.get(domain) ?? []), mailbox]);
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b));
}
