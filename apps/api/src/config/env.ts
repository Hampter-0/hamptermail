import { z } from "zod";

function emptyAsUndefined(value: unknown) {
  if (value === "") {
    return undefined;
  }
  return value;
}

function booleanFlag(name: string) {
  return z.preprocess(
    emptyAsUndefined,
    z
      .enum(["true", "false"], `${name} must be true or false`)
      .transform((value) => value === "true")
      .optional(),
  );
}

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().min(1).default("0.0.0.0"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  // Compose passes unset variables as empty strings.
  WEB_DIST_DIR: z.preprocess(emptyAsUndefined, z.string().min(1).optional()),
  MIGRATIONS_DIR: z.preprocess(emptyAsUndefined, z.string().min(1).optional()),
  APP_URL: z.url({ protocol: /^https?$/ }).default("http://localhost:3000"),
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
  // Without this, a reverse proxy's address counts as everyone's address.
  TRUST_PROXY: booleanFlag("TRUST_PROXY").default(false),
  // The settings folder of docker-mailserver, to create and remove its accounts.
  MAILSERVER_CONFIG_DIR: z.preprocess(emptyAsUndefined, z.string().min(1).optional()),
  // With the two files of your Firebase project, for notifications on Android.
  FIREBASE_DIR: z.preprocess(emptyAsUndefined, z.string().min(1).optional()),
  // Asks GitHub a few times a day whether there is a new version.
  UPDATE_CHECK: booleanFlag("UPDATE_CHECK").default(true),
  SETUP_TOKEN: z.preprocess(
    emptyAsUndefined,
    z.string().trim().min(12, "SETUP_TOKEN must be at least 12 characters").optional(),
  ),
  SMTP_HOST: z.preprocess(emptyAsUndefined, z.string().trim().min(1).optional()),
  SMTP_PORT: z.preprocess(emptyAsUndefined, z.coerce.number().int().min(1).max(65535).default(587)),
  SMTP_USER: z.preprocess(emptyAsUndefined, z.string().optional()),
  SMTP_PASSWORD: z.preprocess(emptyAsUndefined, z.string().optional()),
  // Unset means: TLS from the start on port 465, STARTTLS when the server offers it otherwise.
  SMTP_SECURE: booleanFlag("SMTP_SECURE"),
  MAIL_FROM: z.preprocess(emptyAsUndefined, z.string().min(3).optional()),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }

  return result.data;
}
