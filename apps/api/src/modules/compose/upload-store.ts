import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Transform, type Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { MAX_UPLOAD_BYTES, type Upload } from "@hamptermail/shared";
import { SendError } from "./send-error.js";

interface StoredUpload extends Upload {
  owner: string;
  usedAt: number;
}

export interface UploadFile extends Upload {
  content: Buffer;
}

export interface UploadStore {
  add: (owner: string, file: { name: string; type: string }, content: Readable) => Promise<Upload>;
  read: (owner: string, id: string) => Promise<UploadFile | undefined>;
  close: () => Promise<void>;
}

const KEEP_MS = 12 * 60 * 60_000;
const CLEAN_EVERY_MS = 10 * 60_000;
const MAX_BYTES_PER_OWNER = 500_000_000;

function limitSize() {
  let size = 0;
  return new Transform({
    transform(chunk: Buffer, _encoding, done) {
      size += chunk.length;
      if (size > MAX_UPLOAD_BYTES) {
        done(new SendError("TOO_LARGE"));
        return;
      }
      done(null, chunk);
    },
  });
}

// Holds attachments while someone writes. They end up in the draft or the message, so losing
// them in a restart is fine.
export function createUploadStore(): UploadStore {
  const uploads = new Map<string, StoredUpload>();
  let folder: Promise<string> | undefined;

  function openFolder() {
    folder ??= mkdtemp(join(tmpdir(), "hamptermail-"));
    return folder;
  }

  async function remove(id: string) {
    uploads.delete(id);
    await rm(join(await openFolder(), id), { force: true });
  }

  async function removeOld() {
    const old = [...uploads.values()].filter(({ usedAt }) => usedAt < Date.now() - KEEP_MS);
    await Promise.all(old.map(({ id }) => remove(id)));
  }

  // The longest unused go first when someone has too much waiting.
  async function makeRoom(owner: string) {
    const newestFirst = [...uploads.values()]
      .filter((upload) => upload.owner === owner)
      .sort((a, b) => b.usedAt - a.usedAt);
    let total = 0;
    for (const { id, size } of newestFirst) {
      total += size;
      if (total > MAX_BYTES_PER_OWNER) {
        await remove(id);
      }
    }
  }

  const timer = setInterval(() => void removeOld(), CLEAN_EVERY_MS).unref();

  return {
    add: async (owner, { name, type }, content) => {
      const id = randomUUID();
      const path = join(await openFolder(), id);
      const target = createWriteStream(path);
      try {
        await pipeline(content, limitSize(), target);
      } catch (error) {
        await rm(path, { force: true });
        throw error;
      }
      const upload = { id, name, type, size: target.bytesWritten };
      uploads.set(id, { ...upload, owner, usedAt: Date.now() });
      await makeRoom(owner);
      return upload;
    },
    read: async (owner, id) => {
      const upload = uploads.get(id);
      if (upload?.owner !== owner) {
        return undefined;
      }
      upload.usedAt = Date.now();
      const { name, type, size } = upload;
      return { id, name, type, size, content: await readFile(join(await openFolder(), id)) };
    },
    close: async () => {
      clearInterval(timer);
      if (folder) {
        await rm(await folder, { recursive: true, force: true });
      }
    },
  };
}
