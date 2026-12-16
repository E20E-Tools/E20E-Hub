import { studySchema, type Study } from "./lab-study";
const encode = (v: Uint8Array) => {
  let out = "";
  for (let i = 0; i < v.length; i += 8192)
    out += String.fromCharCode(...v.subarray(i, i + 8192));
  return btoa(out);
};
const decode = (v: string) => Uint8Array.from(atob(v), (c) => c.charCodeAt(0));
const utf = new TextEncoder();
async function derive(password: string, salt: Uint8Array<ArrayBuffer>) {
  const material = await crypto.subtle.importKey(
    "raw",
    utf.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
export async function seal(study: Study, password: string) {
  if (password.length < 10) throw Error();
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await derive(password, salt),
    utf.encode(JSON.stringify(studySchema.parse(study))),
  );
  return JSON.stringify({
    format: "muhaki-aes-1",
    salt: encode(salt),
    iv: encode(iv),
    data: encode(new Uint8Array(data)),
  });
}
export async function unseal(raw: string, password: string) {
  if (raw.length > 8000000) throw Error();
  const value = JSON.parse(raw);
  if (value.format === "muhaki-aes-1") {
    const salt = decode(value.salt),
      iv = decode(value.iv);
    if (salt.length !== 16 || iv.length !== 12 || !password) throw Error();
    const data = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      await derive(password, salt),
      decode(value.data),
    );
    return studySchema.parse(JSON.parse(new TextDecoder().decode(data)));
  }
  return studySchema.parse(value);
}
export type Revision = {
  id: string;
  time: number;
  name: string;
  locked: boolean;
  data: string;
};
const prefix = "muhaki:study:";
export function revisions(): Revision[] {
  return Object.keys(localStorage)
    .filter((k) => k.startsWith(prefix))
    .flatMap((k) => {
      try {
        const entry = JSON.parse(localStorage.getItem(k)!);
        return entry.id === k &&
          typeof entry.name === "string" &&
          typeof entry.data === "string"
          ? [entry as Revision]
          : [];
      } catch {
        return [];
      }
    })
    .sort((x, y) => y.time - x.time);
}
export function saveLocal(
  s: Study,
  data: string,
  locked: boolean,
  id = prefix + crypto.randomUUID(),
) {
  if (!id.startsWith(prefix)) throw Error();
  const time = Date.now();
  localStorage.setItem(
    id,
    JSON.stringify({
      id,
      time,
      name: locked
        ? "••••"
        : [s.command?.client, s.org, s.command?.branch, s.reference]
            .filter(Boolean)
            .join(" / ") || "MUHAKI",
      locked,
      data,
    }),
  );
  return id;
}
