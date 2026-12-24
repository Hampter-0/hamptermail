import { z } from "zod";

export const mailAddressSchema = z.object({ name: z.string(), address: z.string() });

export type MailAddress = z.infer<typeof mailAddressSchema>;
