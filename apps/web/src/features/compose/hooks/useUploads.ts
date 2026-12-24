import { MAX_UPLOAD_BYTES, type Upload } from "@hamptermail/shared";
import { useState } from "react";
import { addUpload } from "../compose.api.js";

export interface UploadItem {
  key: string;
  name: string;
  size: number;
  upload?: Upload;
  failure?: string;
}

function toItem(upload: Upload): UploadItem {
  return { key: upload.id, name: upload.name, size: upload.size, upload };
}

export function useUploads(mailboxId: string, start: Upload[]) {
  const [items, setItems] = useState(() => start.map(toItem));

  function change(key: string, update: Partial<UploadItem>) {
    setItems((current) =>
      current.map((item) => {
        if (item.key !== key) {
          return item;
        }
        return { ...item, ...update };
      }),
    );
  }

  async function add(file: File) {
    const key = crypto.randomUUID();
    const item: UploadItem = { key, name: file.name, size: file.size };
    if (file.size > MAX_UPLOAD_BYTES) {
      setItems((current) => [...current, { ...item, failure: "Too big, 25 MB at most" }]);
      return;
    }
    setItems((current) => [...current, item]);
    try {
      change(key, { upload: await addUpload(mailboxId, file) });
    } catch {
      change(key, { failure: "Could not upload this" });
    }
  }

  return {
    items,
    isUploading: items.some(({ upload, failure }) => !upload && !failure),
    add: (files: Iterable<File>) => {
      for (const file of files) {
        void add(file);
      }
    },
    remove: (key: string) => {
      setItems((current) => current.filter((item) => item.key !== key));
    },
  };
}
