import { z } from "zod";

// What the app needs to sign up at Google for this server. Not secret, unlike the server's key.
export const pushAppSchema = z.object({
  projectId: z.string(),
  appId: z.string(),
  apiKey: z.string(),
  senderId: z.string(),
});

// Null when this server doesn't send any.
export const pushSettingsSchema = z.object({ app: pushAppSchema.nullable() });

export const pushDeviceSchema = z.object({
  token: z.string().min(20).max(4096),
  // Mailboxes this phone doesn't want to hear about.
  muted: z.array(z.string().max(100)).max(1000),
});

export type PushApp = z.infer<typeof pushAppSchema>;
export type PushDeviceInput = z.infer<typeof pushDeviceSchema>;
