import { healthReportSchema, type HealthReport } from "@hamptermail/shared";

export async function getHealth(): Promise<HealthReport | null> {
  try {
    // a degraded API answers 503 with the same report, so the status code doesn't matter here
    const response = await fetch("/health");
    return healthReportSchema.parse(await response.json());
  } catch {
    return null;
  }
}
