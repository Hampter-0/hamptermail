import { readFile } from "node:fs/promises";
import path from "node:path";
import type { PushApp } from "@hamptermail/shared";
import { z } from "zod";

// The app only gets its messages when it's registered with this name.
const PACKAGE_NAME = "nl.hampternom.hamptermail";

const appFileSchema = z.object({
  project_info: z.object({ project_number: z.string(), project_id: z.string() }),
  client: z.array(
    z.object({
      client_info: z.object({
        mobilesdk_app_id: z.string(),
        android_client_info: z.object({ package_name: z.string() }).optional(),
      }),
      api_key: z.array(z.object({ current_key: z.string() })).min(1),
    }),
  ),
});

const keyFileSchema = z.object({
  type: z.literal("service_account"),
  project_id: z.string(),
  client_email: z.string(),
  private_key: z.string().includes("PRIVATE KEY"),
});

export interface FirebaseKey {
  projectId: string;
  email: string;
  privateKey: string;
}

export interface FirebaseConfig {
  app: PushApp;
  key: FirebaseKey;
}

async function readJson<T>(folder: string, name: string, schema: z.ZodType<T>) {
  let text: string;
  try {
    text = await readFile(path.join(folder, name), "utf8");
  } catch {
    throw new Error(`Could not read ${name}`);
  }
  try {
    return schema.parse(JSON.parse(text));
  } catch {
    // Without details, because they could show a part of the key.
    throw new Error(`${name} isn't the file we expected from Firebase`);
  }
}

// Reads the two files you get from Firebase.
export async function readFirebaseConfig(folder: string): Promise<FirebaseConfig> {
  const appFile = await readJson(folder, "google-services.json", appFileSchema);
  const keyFile = await readJson(folder, "service-account.json", keyFileSchema);
  const client = appFile.client.find(
    ({ client_info: { android_client_info: info } }) => info?.package_name === PACKAGE_NAME,
  );
  const [apiKey] = client?.api_key ?? [];
  if (!client || !apiKey) {
    throw new Error(`google-services.json has no Android app named ${PACKAGE_NAME}`);
  }
  if (keyFile.project_id !== appFile.project_info.project_id) {
    throw new Error("The two Firebase files are from different projects");
  }
  return {
    app: {
      projectId: appFile.project_info.project_id,
      appId: client.client_info.mobilesdk_app_id,
      apiKey: apiKey.current_key,
      senderId: appFile.project_info.project_number,
    },
    key: {
      projectId: keyFile.project_id,
      email: keyFile.client_email,
      privateKey: keyFile.private_key,
    },
  };
}
