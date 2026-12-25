import { lookup, type LookupAddress, type LookupOptions } from "node:dns";
import { BlockList, isIP } from "node:net";

const privateAddresses = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 3],
] as const) {
  privateAddresses.addSubnet(network, prefix);
}
// All normal addresses on the internet start like this.
const publicIpv6 = new BlockList();
publicIpv6.addSubnet("2000::", 3, "ipv6");
// These carry an old address inside, which could be a private one.
privateAddresses.addSubnet("2002::", 16, "ipv6");

export function isPublicAddress(address: string) {
  if (isIP(address) === 4) {
    return !privateAddresses.check(address);
  }
  return publicIpv6.check(address, "ipv6") && !privateAddresses.check(address, "ipv6");
}

type Callback = (
  error: NodeJS.ErrnoException | null,
  address: string | LookupAddress[],
  family?: number,
) => void;

// Finds the address of a server, but never one inside our own network. Used for the connection
// itself, so the name can't point somewhere else a moment later.
export function publicLookup(hostname: string, options: LookupOptions, callback: Callback) {
  lookup(hostname, { ...options, all: true }, (error, found) => {
    if (error) {
      callback(error, "");
      return;
    }
    const allowed = found.filter(({ address }) => isPublicAddress(address));
    const [first] = allowed;
    if (!first) {
      callback(new Error("This server isn't on the internet"), "");
      return;
    }
    if (options.all) {
      callback(null, allowed);
      return;
    }
    callback(null, first.address, first.family);
  });
}
