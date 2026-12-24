export interface AuthEmailUser {
  name: string;
  email: string;
}

export interface SignInDetails {
  userAgent?: string | null;
  ipAddress?: string | null;
  createdAt: Date;
}

// What auth needs to be able to send; the email module implements it.
export interface AuthEmails {
  sendResetPassword: (user: AuthEmailUser, token: string) => Promise<void>;
  sendSignInCode: (user: AuthEmailUser, code: string) => Promise<void>;
  sendEmailChanged: (user: AuthEmailUser, newAddress: string) => Promise<void>;
  sendPasswordChanged: (user: AuthEmailUser) => Promise<void>;
  sendTwoFactorDisabled: (user: AuthEmailUser) => Promise<void>;
  sendPasskeyAdded: (user: AuthEmailUser) => Promise<void>;
  sendNewSignIn: (user: AuthEmailUser, session: SignInDetails) => Promise<void>;
}
