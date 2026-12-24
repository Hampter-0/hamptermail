import type { ChangeEmailInput } from "@hamptermail/shared";
import { failure, testPassword, testUser, type FakeApiState } from "./fake-api.js";

export const testEmailCode = "654321";

const noContent = () => new Response(null, { status: 204 });

export function signIn(state: FakeApiState, body: unknown) {
  if ((body as { password: string }).password !== testPassword) {
    return failure(401);
  }
  if (state.twoFactorEnabled) {
    const twoFactorMethods = ["otp"];
    if (state.twoFactorMethod === "app") {
      twoFactorMethods.push("totp");
    }
    return Response.json({ twoFactorRedirect: true, twoFactorMethods });
  }
  state.signedIn = true;
  return Response.json({});
}

export function sessionBody(state: FakeApiState) {
  if (!state.signedIn) {
    return null;
  }
  const { role, twoFactorEnabled } = state;
  return { user: { ...testUser, ...state.user, role, twoFactorEnabled } };
}

function getAccount({ canEmail, twoFactorEnabled, twoFactorMethod }: FakeApiState) {
  if (!twoFactorEnabled) {
    return Response.json({ canEmail, twoFactorMethod: null });
  }
  return Response.json({ canEmail, twoFactorMethod });
}

function changeEmail(state: FakeApiState, { email, password }: ChangeEmailInput) {
  if (password !== testPassword) {
    return failure(422, "INVALID_PASSWORD");
  }
  state.user.email = email;
  return noContent();
}

function verifyEmailCode(state: FakeApiState, code: string) {
  if (code !== testEmailCode) {
    return failure(401, "INVALID_CODE");
  }
  state.signedIn = true;
  state.twoFactorEnabled = true;
  state.twoFactorMethod = "email";
  return Response.json({});
}

export function respondToAccount(state: FakeApiState, route: string, body: unknown) {
  const routes: Record<string, (() => Response) | undefined> = {
    "GET /api/account": () => getAccount(state),
    "PUT /api/account/name": () => {
      state.user.name = (body as { name: string }).name;
      return noContent();
    },
    "PUT /api/account/email": () => changeEmail(state, body as ChangeEmailInput),
    "PUT /api/account/picture": () => {
      state.user.image = "/api/pictures/jane?v=1";
      return noContent();
    },
    "DELETE /api/account/picture": () => {
      state.user.image = null;
      return noContent();
    },
    "POST /api/auth/two-factor/send-otp": () => {
      state.codesSent += 1;
      return Response.json({ status: true });
    },
    "POST /api/auth/two-factor/verify-otp": () =>
      verifyEmailCode(state, (body as { code: string }).code),
  };
  return routes[route]?.();
}
