import { z } from "zod";

export const healthReportSchema = z.object({
  status: z.enum(["ok", "degraded"]),
  database: z.enum(["up", "down"]),
});

export type HealthReport = z.infer<typeof healthReportSchema>;
