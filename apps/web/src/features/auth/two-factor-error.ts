import { ApiError } from "../../lib/api.js";

export type TwoFactorFailure = "wrong" | "expired" | "locked" | "unknown";

export function twoFactorFailure(error: unknown): TwoFactorFailure {
  if (!(error instanceof ApiError)) {
    return "unknown";
  }
  if (error.code === "INVALID_TWO_FACTOR_COOKIE") {
    return "expired";
  }
  if (error.status === 429) {
    return "locked";
  }
  if (error.status === 401) {
    return "wrong";
  }
  return "unknown";
}
