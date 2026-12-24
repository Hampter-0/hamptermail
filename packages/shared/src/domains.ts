import { z } from "zod";

const hostnameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/, "Enter a hostname, without https:// or a port");

const portSchema = z.coerce
  .number("Enter a port number")
  .int()
  .min(1, "Enter a port between 1 and 65535")
  .max(65535, "Enter a port between 1 and 65535");

export const saveDomainSchema = z.object({
  name: hostnameSchema.refine((name) => name.includes("."), "Enter a domain like example.com"),
  host: hostnameSchema,
  imapPort: portSchema,
  smtpPort: portSchema,
  sievePort: portSchema,
  verifyCertificate: z.boolean(),
});

export const domainSchema = saveDomainSchema.extend({
  id: z.string(),
  mailboxCount: z.number(),
});

export type SaveDomainInput = z.infer<typeof saveDomainSchema>;
export type Domain = z.infer<typeof domainSchema>;
