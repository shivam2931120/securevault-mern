import { z } from "zod";
export const emailSchema = z.string().trim().toLowerCase().max(254).email();
export const masterSchema = z.string().min(12).max(128);
export const uuidSchema = z
  .string()
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  );
export const base64 = (min: number, max = min) =>
  z
    .string()
    .max(Math.ceil(max / 3) * 4)
    .refine((value) => {
      try {
        const raw = atob(value);
        return raw.length >= min && raw.length <= max && btoa(raw) === value;
      } catch {
        return false;
      }
    }, "Invalid canonical base64 or decoded length");
export const verifierSchema = z
  .object({
    cryptoVersion: z.literal(1),
    encryptedData: base64(39),
    iv: base64(12),
  })
  .strict();
export const envelopeSchema = z
  .object({
    id: uuidSchema,
    cryptoVersion: z.literal(1),
    encryptedData: base64(17, 65536),
    iv: base64(12),
  })
  .strict();
export const updateSchema = envelopeSchema
  .omit({ id: true })
  .extend({ revision: z.number().int().positive() })
  .strict();
export const revisionSchema = z
  .object({ revision: z.number().int().positive() })
  .strict();
export const paramsSchema = z.object({ email: emailSchema }).strict();
export const loginSchema = paramsSchema
  .extend({ authSecret: base64(32) })
  .strict();
export const registerSchema = loginSchema
  .extend({
    authSalt: base64(16),
    vaultSalt: base64(16),
    protocolVersion: z.literal(1),
    kdfIterations: z.literal(600000),
    verifier: verifierSchema,
  })
  .strict()
  .refine((v) => v.authSalt !== v.vaultSalt, {
    message: "Salts must differ",
    path: ["vaultSalt"],
  });
const tags = z
  .array(z.string().trim().min(1).max(24))
  .transform((v) => [...new Set(v)])
  .pipe(z.array(z.string()).max(10));
const common = {
  title: z.string().trim().min(1).max(100),
  tags,
  favourite: z.boolean(),
};
const url = z
  .string()
  .max(2048)
  .refine((v) => {
    try {
      return !v || ["http:", "https:"].includes(new URL(v).protocol);
    } catch {
      return false;
    }
  }, "Use an http or https URL");
export const contentSchema = z.discriminatedUnion("type", [
  z
    .object({
      ...common,
      type: z.literal("password"),
      username: z.string().max(254),
      password: z.string().min(1).max(512),
      url,
    })
    .strict(),
  z
    .object({
      ...common,
      type: z.literal("note"),
      notes: z.string().min(1).max(10000),
    })
    .strict(),
]);
export type Content = z.infer<typeof contentSchema>;
export type Envelope = z.infer<typeof envelopeSchema>;
export type StoredItem = Envelope & {
  revision: number;
  createdAt: string;
  updatedAt: string;
};
export type VaultParams = {
  vaultSalt: string;
  protocolVersion: 1;
  kdfIterations: 600000;
  verifier: z.infer<typeof verifierSchema>;
};
export type Identity = {
  user: { id: string; email: string };
  vault: VaultParams;
};
