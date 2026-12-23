import type { SessionUser } from "@hamptermail/shared";
import { redirect } from "@tanstack/react-router";

// The API checks this too; here it only keeps people off pages that would be empty.
export function redirectUnlessAdmin({ context }: { context: { user: SessionUser } }) {
  if (context.user.role !== "admin") {
    throw redirect({ to: "/settings" });
  }
}
