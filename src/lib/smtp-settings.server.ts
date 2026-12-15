import { resolve4 } from "node:dns/promises";
import { isIP } from "node:net";
import { smtpHostSchema } from "./smtp-settings.shared";

export function isPublicSmtpIp(ip: string): boolean {
  if (isIP(ip) !== 4) return false;
  const [a = 0, b = 0, c = 0] = ip.split(".").map(Number);
  return (
    a > 0 &&
    a < 224 &&
    a !== 10 &&
    a !== 127 &&
    !(a === 100 && b >= 64 && b <= 127) &&
    !(a === 169 && b === 254) &&
    !(a === 172 && b >= 16 && b <= 31) &&
    !(
      a === 192 &&
      (b === 168 || (b === 0 && (c === 0 || c === 2)) || (b === 88 && c === 99))
    ) &&
    !(a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) &&
    !(a === 203 && b === 0 && c === 113)
  );
}

export async function resolveSmtpAddress(host: string): Promise<string> {
  const addresses = await resolve4(smtpHostSchema.parse(host));
  if (!addresses[0] || addresses.some((ip) => !isPublicSmtpIp(ip))) {
    throw new Error("Invalid SMTP host");
  }
  return addresses[0];
}

export async function readSmtpSettings() {
  const { supabaseAdmin } =
    await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("smtp_settings")
    .select("enabled, host, port, username, encrypted_password, revision")
    .eq("id", true)
    .single();
  if (error || !data) throw new Error("SMTP settings unavailable");
  return data;
}
