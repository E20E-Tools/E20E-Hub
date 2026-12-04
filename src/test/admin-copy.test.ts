import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { actionLabel, adminDictionaries, adminText } from "@/lib/admin-copy";

describe("admin dictionary", () => {
  it("has every key in both Arabic and English, none empty", () => {
    const ar = Object.keys(adminDictionaries.ar).sort();
    const en = Object.keys(adminDictionaries.en).sort();
    expect(en).toEqual(ar);
    for (const lang of ["ar", "en"] as const)
      for (const [key, value] of Object.entries(adminDictionaries[lang]))
        expect(value.trim(), `${lang}.${key}`).not.toBe("");
  });

  it("fills placeholders and translates audit actions", () => {
    expect(adminText("en", "editProduct", { name: "Radar" })).toBe(
      "Edit Radar",
    );
    expect(actionLabel("en", "product.save")).toBe("Saved a product");
    expect(actionLabel("ar", "product.save")).toBe("حفظ منتج");
    expect(actionLabel("en", "unknown.thing")).toBe("Unknown thing");
    expect(actionLabel("en", "ai.registration-policy")).toBe(
      "Changed the Archy visitor registration limit",
    );
  });

  it("names the self-hosted server's actions in both languages", () => {
    // Written by ea-hub-selfhost (audit.ts, the user_roles trigger, backup.sh).
    const actions = [
      "server.mail-and-keys",
      "server.site-address",
      "server.certificate-renew",
      "server.backup-requested",
      "server.verify-requested",
      "server.restore-requested",
      "server.import-requested",
      "server.update-requested",
      "server.db-password-requested",
      "server.restore",
      "server.backup-download",
      "server.offsite-copy",
      "server.content-export",
      "server.content-import",
      "admin.added",
      "admin.removed",
    ];
    for (const action of actions) {
      const key = `act_${action.replace(/[.-]/g, "_")}`;
      expect(adminDictionaries.ar, action).toHaveProperty(key);
      expect(adminDictionaries.en, action).toHaveProperty(key);
    }
    expect(actionLabel("ar", "server.restore")).toBe("استعادة نسخة احتياطية");
    expect(actionLabel("en", "admin.added")).toBe("Granted admin access");
  });

  it("resolves every message key returned by admin server functions", () => {
    const files = [
      "admin.functions.ts",
      "ai-settings.functions.ts",
      "contact-settings.functions.ts",
    ];
    for (const file of files) {
      const source = readFileSync(join(__dirname, "../lib", file), "utf8");
      for (const [, key] of source.matchAll(/message: "([^"]+)"/g))
        expect(adminDictionaries.en, `${file}: ${key}`).toHaveProperty(key!);
    }
  });

  it("keeps Arabic text out of admin components (it belongs in the dictionary)", () => {
    const dir = join(__dirname, "../components/admin");
    for (const file of readdirSync(dir)) {
      const source = readFileSync(join(dir, file), "utf8");
      // The language names in aria labels are the only allowed literal Arabic.
      const stripped = source.replace(/"العربية"/g, "");
      expect(/[\u0600-\u06FF]/.test(stripped), file).toBe(false);
    }
  });
});
