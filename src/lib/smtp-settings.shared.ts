import { z } from "zod";

export const smtpHostSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(253)
  .regex(
    /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/,
  );

export const smtpSettingsSchema = z.object({
  enabled: z.boolean(),
  host: smtpHostSchema,
  port: z.union([z.literal(465), z.literal(587)]),
  username: z.string().trim().toLowerCase().email().max(255),
  password: z
    .string()
    .max(512)
    .refine((value) => !/[\u0000\r\n]/.test(value)),
});

export type SmtpDraft = z.infer<typeof smtpSettingsSchema>;
