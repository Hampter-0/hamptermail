import { APP_NAME, type HealthReport } from "@hamptermail/shared";

interface Props {
  health: HealthReport | null;
}

function statusText(health: HealthReport | null) {
  if (!health) {
    return "The API is not reachable";
  }
  if (health.database === "down") {
    return "The API is running, but the database is down";
  }
  return "Everything is running";
}

export function StatusPage({ health }: Props) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
      <img src="/favicon.svg" alt="" className="size-20" />
      <h1 className="text-2xl font-semibold">{APP_NAME}</h1>
      <p className="text-text-muted">{statusText(health)}</p>
    </main>
  );
}
