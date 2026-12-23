import { failure, testPassword, type FakeApiState } from "./fake-api.js";

export const testCode = "123456";
export const testBackupCode = "abcde-12345";

interface SecurityBody {
  password?: string;
  currentPassword?: string;
  code?: string;
  id?: string;
  name?: string;
}

function verify(state: FakeApiState, valid: boolean) {
  if (!valid) {
    return failure(401, "INVALID_CODE");
  }
  state.signedIn = true;
  state.twoFactorEnabled = true;
  return Response.json({});
}

function withPassword(password: string | undefined, answer: () => Response) {
  if (password !== testPassword) {
    return failure(400, "INVALID_PASSWORD");
  }
  return answer();
}

export function respondToSecurity(state: FakeApiState, route: string, input: unknown) {
  const body = (input ?? {}) as SecurityBody;
  const routes: Record<string, (() => Response) | undefined> = {
    "POST /api/auth/two-factor/enable": () =>
      withPassword(body.password, () =>
        Response.json({
          totpURI: "otpauth://totp/Hamptermail:jane?secret=JBSWY3DPEHPK3PXP",
          backupCodes: [testBackupCode],
        }),
      ),
    "POST /api/auth/two-factor/disable": () =>
      withPassword(body.password, () => {
        state.twoFactorEnabled = false;
        return Response.json({ status: true });
      }),
    "POST /api/auth/two-factor/verify-totp": () => verify(state, body.code === testCode),
    "POST /api/auth/two-factor/verify-backup-code": () =>
      verify(state, body.code === testBackupCode),
    "POST /api/auth/change-password": () =>
      withPassword(body.currentPassword, () => Response.json({})),
    "GET /api/auth/passkey/list-user-passkeys": () => Response.json(state.passkeys),
    "GET /api/auth/passkey/generate-register-options": () => Response.json({ challenge: "abc" }),
    "GET /api/auth/passkey/generate-authenticate-options": () =>
      Response.json({ challenge: "abc" }),
    "POST /api/auth/passkey/verify-registration": () => {
      const created = { id: "new", name: body.name ?? "", createdAt: "2026-12-23T12:00:00Z" };
      state.passkeys = [...state.passkeys, created];
      return Response.json(created);
    },
    "POST /api/auth/passkey/verify-authentication": () => {
      state.signedIn = true;
      return Response.json({});
    },
    "POST /api/auth/passkey/delete-passkey": () => {
      state.passkeys = state.passkeys.filter((passkey) => passkey.id !== body.id);
      return Response.json({ status: true });
    },
  };
  return routes[route]?.();
}
