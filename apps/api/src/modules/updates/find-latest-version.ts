import { z } from "zod";

const RELEASE_URL = "https://api.github.com/repos/Hampter-0/hamptermail/releases/latest";
const REGISTRY_URL = "https://ghcr.io";
const IMAGE = "hampter-0/hamptermail";
const MANIFEST_TYPE = "application/vnd.oci.image.index.v1+json";
const TIMEOUT_MS = 15_000;

// Nothing but numbers, because it ends up in an email and a link.
const releaseSchema = z.object({ tag_name: z.string().regex(/^v\d+\.\d+\.\d+$/) });
const passSchema = z.object({ token: z.string() });

export type FindLatestVersion = () => Promise<string | undefined>;

async function ask(request: typeof fetch, url: string, headers: Record<string, string> = {}) {
  const response = await request(url, {
    headers: { "user-agent": "Hamptermail", ...headers },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok && response.status !== 404) {
    throw new Error(`${new URL(url).hostname} answered with status ${String(response.status)}`);
  }
  return response;
}

async function hasImage(request: typeof fetch, version: string) {
  // Everyone gets a pass, but you do have to ask for one.
  const pass = await ask(request, `${REGISTRY_URL}/token?scope=repository:${IMAGE}:pull`);
  const { token } = passSchema.parse(await pass.json());
  const manifest = await ask(request, `${REGISTRY_URL}/v2/${IMAGE}/manifests/${version}`, {
    authorization: `Bearer ${token}`,
    accept: MANIFEST_TYPE,
  });
  return manifest.ok;
}

// A release is there a few minutes before its image, and updating too early does nothing.
export function createFindLatestVersion(request: typeof fetch = fetch): FindLatestVersion {
  return async () => {
    const response = await ask(request, RELEASE_URL);
    if (!response.ok) {
      return undefined;
    }
    const version = releaseSchema.parse(await response.json()).tag_name.slice(1);
    if (!(await hasImage(request, version))) {
      return undefined;
    }
    return version;
  };
}
