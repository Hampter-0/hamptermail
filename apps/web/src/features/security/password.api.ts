import { apiFetch } from "../../lib/api.js";

export async function changePassword(currentPassword: string, newPassword: string) {
  await apiFetch("/api/auth/change-password", "POST", {
    currentPassword,
    newPassword,
    revokeOtherSessions: true,
  });
}
