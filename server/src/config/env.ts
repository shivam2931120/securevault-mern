import { z } from "zod";
const schema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  MONGODB_URI: z.string().regex(/^mongodb(?:\+srv)?:\/\//),
  APP_ORIGIN: z
    .url()
    .refine(
      (v) =>
        ["http:", "https:"].includes(new URL(v).protocol) &&
        new URL(v).origin === v,
      "APP_ORIGIN must be an exact origin",
    ),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(1).default(0),
  SESSION_TTL_HOURS: z.coerce
    .number()
    .refine((v) => v === 8)
    .default(8),
});
export function readConfig(env: NodeJS.ProcessEnv = process.env) {
  const c = schema.parse(env);
  if (c.NODE_ENV === "production" && !c.APP_ORIGIN.startsWith("https://"))
    throw new Error("Production APP_ORIGIN requires HTTPS");
  return c;
}
export type Config = ReturnType<typeof readConfig>;
