// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { createHash, randomBytes } from "node:crypto";
import { mkdtemp } from "node:fs/promises";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { checkFolder, rcloneTarget } from "../server/rclone";
import {
  algorithmsFor,
  fetchHostKey,
  hostKeyFrom,
  kexinit,
  packet,
  parseHostKey,
} from "../server/ssh-hostkey";

afterEach(() => vi.unstubAllEnvs());

const str = (v: Buffer | string) => {
  const b = typeof v === "string" ? Buffer.from(v) : v;
  const n = Buffer.alloc(4);
  n.writeUInt32BE(b.length);
  return Buffer.concat([n, b]);
};
/** A host key blob like a real ed25519 one: string type, string key. */
const blob = Buffer.concat([str("ssh-ed25519"), str(randomBytes(32))]);
const reply = Buffer.concat([
  Buffer.from([31]),
  str(blob),
  str(randomBytes(32)),
  str("sig"),
]);

describe("SSH host key", () => {
  it("builds padded packets", () => {
    for (const len of [1, 7, 8, 100]) {
      const p = packet(Buffer.alloc(len));
      expect(p.length % 8).toBe(0);
      expect(p.readUInt32BE(0)).toBe(p.length - 4);
      expect(p[4]).toBeGreaterThanOrEqual(4);
    }
    expect(kexinit()[0]).toBe(20);
  });

  it("reads the key, its known_hosts line and fingerprint", () => {
    const k = hostKeyFrom(reply, "backup.example.com", 2222);
    expect(k.type).toBe("ssh-ed25519");
    expect(k.line).toBe(
      `[backup.example.com]:2222 ssh-ed25519 ${blob.toString("base64")}`,
    );
    expect(k.fingerprint).toBe(
      "SHA256:" +
        createHash("sha256").update(blob).digest("base64").replace(/=+$/, ""),
    );
    expect(hostKeyFrom(reply, "h", 22).line.startsWith("h ssh-ed25519 ")).toBe(
      true,
    );
    expect(parseHostKey(k.line)).toEqual({
      type: "ssh-ed25519",
      blob: blob.toString("base64"),
    });
    expect(parseHostKey("not a key")).toBeNull();
    expect(algorithmsFor("ssh-rsa")).toBe("rsa-sha2-512 rsa-sha2-256");
  });

  it("asks a server for its key without signing in", async () => {
    const seen: number[] = [];
    const server = net.createServer((sock) => {
      sock.write("a banner line\r\nSSH-2.0-Fake_1.0\r\n");
      sock.write(packet(kexinit()));
      let buf = Buffer.alloc(0);
      let version = false;
      sock.on("data", (d) => {
        buf = Buffer.concat([buf, d]);
        if (!version) {
          const nl = buf.indexOf("\n");
          if (nl < 0) return;
          buf = buf.subarray(nl + 1);
          version = true;
        }
        while (buf.length >= 5 && buf.length >= 4 + buf.readUInt32BE(0)) {
          const len = buf.readUInt32BE(0);
          const kind = buf[5]!;
          seen.push(kind);
          buf = buf.subarray(4 + len);
          if (kind === 30) sock.write(packet(reply));
        }
      });
    });
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    const port = (server.address() as net.AddressInfo).port;
    try {
      const k = await fetchHostKey("127.0.0.1", port);
      expect(k.type).toBe("ssh-ed25519");
      expect(seen).toEqual([20, 30]);
    } finally {
      server.close();
    }
  });

  it("fails clearly when nothing answers", async () => {
    const server = net.createServer((sock) => sock.end("HTTP/1.1 400\r\n\r\n"));
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    const port = (server.address() as net.AddressInfo).port;
    try {
      await expect(fetchHostKey("127.0.0.1", port, 2000)).rejects.toThrow(
        /closed|SSH/,
      );
    } finally {
      server.close();
    }
  });
});

describe("rclone destinations", () => {
  it("needs the essential settings of each kind", () => {
    expect(rcloneTarget("sftp")).toBeNull();
    vi.stubEnv("OFFSITE_REMOTE_HOST", "nas.example.com");
    vi.stubEnv("OFFSITE_REMOTE_USER", "backup");
    expect(rcloneTarget("sftp")).toBeNull(); // no password or key
    vi.stubEnv("OFFSITE_REMOTE_PASSWORD", "pw");
    const sftp = rcloneTarget("sftp")!;
    expect(sftp.remote).toBe("dest:ea-hub-backups");
    expect(sftp.label).toBe("sftp://backup@nas.example.com:22/ea-hub-backups/");
    expect(sftp.label).not.toContain("pw");
    expect(sftp.identity).not.toContain("pw");
    expect(rcloneTarget("smb")).toBeNull(); // the share is needed
    vi.stubEnv("OFFSITE_REMOTE_PATH", "/backups/ea-hub/");
    expect(rcloneTarget("smb")!.remote).toBe("dest:backups/ea-hub");
    expect(rcloneTarget("webdav")).toBeNull();
    vi.stubEnv(
      "OFFSITE_REMOTE_URL",
      "https://cloud.example.com/remote.php/dav/files/backup/",
    );
    expect(rcloneTarget("webdav")!.settings).toMatchObject({
      type: "webdav",
      url: "https://cloud.example.com/remote.php/dav/files/backup",
      vendor: "other",
    });
    vi.stubEnv("OFFSITE_FOLDER_MOUNT", "/mnt/x");
    expect(rcloneTarget("folder")!.remote).toBe("/mnt/x/backups/ea-hub");
    expect(rcloneTarget("other")).toBeNull();
  });

  it("refuses a folder that is missing or on the backups' disk", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "eahub-folder-"));
    vi.stubEnv("OFFSITE_FOLDER_MOUNT", path.join(dir, "missing"));
    await expect(checkFolder(dir)).rejects.toThrow(/not there/);
    vi.stubEnv("OFFSITE_FOLDER_MOUNT", dir);
    await expect(checkFolder(tmpdir())).rejects.toThrow(/same disk/);
  });
});
