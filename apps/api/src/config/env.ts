import { z } from "zod";

function emptyAsUndefined(value: unknown) {
  if (value === "") {
    return undefined;
  }
  return value;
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
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }

  return result.data;
}
