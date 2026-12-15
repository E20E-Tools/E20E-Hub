import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { expect, it } from "vitest";
import { resolveSmtpAddress, isPublicSmtpIp } from "@/lib/smtp-settings.server";
import { smtpHostSchema } from "@/lib/smtp-settings.shared";

it("keeps the SMTP credential table inaccessible to browser roles", async () => {
  const db = await PGlite.create();
  try {
    await db.exec(
      "create role anon; create role authenticated; create role service_role bypassrls;",
    );
    await db.exec(
      await readFile("drizzle/migrations/0097_smtp_settings.sql", "utf8"),
    );
    const grants = await db.query(`select
      has_table_privilege('anon','public.smtp_settings','select') as anon_can_read,
      has_table_privilege('authenticated','public.smtp_settings','select') as user_can_read,
      has_table_privilege('service_role','public.smtp_settings','update') as service_can_write`);
    expect(grants.rows).toEqual([
      { anon_can_read: false, user_can_read: false, service_can_write: true },
    ]);
    await expect(
      db.exec("update public.smtp_settings set encrypted_password='plaintext'"),
    ).rejects.toThrow();
  } finally {
    await db.close();
  }
});

it("rejects local networks and numeric hosts in the editable setting", async () => {
  expect(isPublicSmtpIp("198.54.116.35")).toBe(true);
  for (const ip of [
    "127.0.0.1",
    "10.0.0.1",
    "169.254.169.254",
    "172.16.0.1",
    "192.168.1.1",
    "100.64.0.1",
    "::1",
  ]) {
    expect(isPublicSmtpIp(ip)).toBe(false);
  }
  expect(smtpHostSchema.safeParse("business32-4.web-hosting.com").success).toBe(
    true,
  );
  await expect(resolveSmtpAddress("127.0.0.1")).rejects.toThrow();
});
