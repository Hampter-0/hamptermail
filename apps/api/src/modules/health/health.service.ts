import type { HealthReport } from "@hamptermail/shared";
import type { HealthRepository } from "./health.repository.js";

export interface HealthService {
  check: () => Promise<HealthReport>;
}

export function createHealthService(repository: HealthRepository): HealthService {
  return {
    check: async () => {
      const database = await checkDatabase(repository);

      if (database === "down") {
        return { status: "degraded", database };
      }

      return { status: "ok", database };
    },
  };
}

async function checkDatabase(repository: HealthRepository): Promise<HealthReport["database"]> {
  try {
    await repository.pingDatabase();
    return "up";
  } catch {
    return "down";
  }
}
