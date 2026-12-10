/**
 * Reads an SSH server's host key, so the admin panel can show its fingerprint before the
 * backups are sent there (SFTP off-server copies). rclone checks the key on every copy
 * (known_hosts); without a saved key it would send the backups to whoever answers.
 *
 * Only the start of the SSH handshake is done: version lines, KEXINIT, and a curve25519 key
 * exchange, whose reply carries the server's host key. Nothing is signed in or sent; the
 * connection is closed right after. The fingerprint is the one `ssh-keygen -lf` prints.
 */
import { createHash, generateKeyPairSync, randomBytes } from "node:crypto";
import net from "node:net";

export type HostKey = {
  /** The key type, e.g. ssh-ed25519. */
  type: string;
  /** known_hosts line: "[host]:port type base64" (just "host type base64" on port 22). */
  line: string;
  /** SHA256:… as ssh-keygen shows it. */
  fingerprint: string;
};

const HOST_KEY_ALGOS = [
  "ssh-ed25519",
  "ecdsa-sha2-nistp256",
  "ecdsa-sha2-nistp384",
  "ecdsa-sha2-nistp521",
  "rsa-sha2-512",
  "rsa-sha2-256",
];

const u32 = (n: number) => {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
};
const str = (v: Buffer | string) => {
  const b = typeof v === "string" ? Buffer.from(v) : v;
  return Buffer.concat([u32(b.length), b]);
};

/** An unencrypted SSH packet (RFC 4253 §6), padded to a multiple of 8. */
export function packet(payload: Buffer): Buffer {
  let pad = 8 - ((5 + payload.length) % 8);
  if (pad < 4) pad += 8;
  return Buffer.concat([
    u32(1 + payload.length + pad),
    Buffer.from([pad]),
    payload,
    randomBytes(pad),
  ]);
}

export function kexinit(): Buffer {
  const ciphers =
    "aes128-ctr,aes256-ctr,aes128-gcm@openssh.com,aes256-gcm@openssh.com,chacha20-poly1305@openssh.com";
  const macs = "hmac-sha2-256,hmac-sha2-512,hmac-sha2-256-etm@openssh.com";
  return Buffer.concat([
    Buffer.from([20]),
    randomBytes(16),
    str("curve25519-sha256,curve25519-sha256@libssh.org"),
    str(HOST_KEY_ALGOS.join(",")),
    str(ciphers),
    str(ciphers),
    str(macs),
    str(macs),
    str("none"),
    str("none"),
    str(""),
    str(""),
    Buffer.from([0]),
    u32(0),
  ]);
}

function readString(buf: Buffer, at: number): [Buffer, number] {
  if (at + 4 > buf.length) throw new Error("short SSH message");
  const len = buf.readUInt32BE(at);
  if (at + 4 + len > buf.length) throw new Error("short SSH message");
  return [buf.subarray(at + 4, at + 4 + len), at + 4 + len];
}

/** The host key from a KEX_ECDH_REPLY payload (message 31). */
export function hostKeyFrom(
  payload: Buffer,
  host: string,
  port: number,
): HostKey {
  if (payload[0] !== 31) throw new Error("unexpected SSH reply");
  const [blob] = readString(payload, 1);
  const [type] = readString(blob, 0);
  const name = port === 22 ? host : `[${host}]:${port}`;
  return {
    type: type.toString(),
    line: `${name} ${type.toString()} ${blob.toString("base64")}`,
    fingerprint:
      "SHA256:" +
      createHash("sha256").update(blob).digest("base64").replace(/=+$/, ""),
  };
}

/** The key type and base64 of a saved known_hosts line (host part ignored). */
export function parseHostKey(
  line: string,
): { type: string; blob: string } | null {
  const m = /^\S+ ((?:ssh|ecdsa)-[a-z0-9@.-]+) ([A-Za-z0-9+/]+={0,2})$/.exec(
    line.trim(),
  );
  return m ? { type: m[1]!, blob: m[2]! } : null;
}

/** For rclone's host_key_algorithms: the algorithms that use a key of this type. */
export function algorithmsFor(type: string): string {
  return type === "ssh-rsa" ? "rsa-sha2-512 rsa-sha2-256" : type;
}

export function fetchHostKey(
  host: string,
  port = 22,
  timeoutMs = 10_000,
): Promise<HostKey> {
  return new Promise((resolve, reject) => {
    const sock = net.connect({ host, port });
    let buf = Buffer.alloc(0);
    let versionSeen = false;
    let sentInit = false;
    const done = (err: Error | null, key?: HostKey) => {
      clearTimeout(timer);
      sock.destroy();
      if (err) reject(err);
      else resolve(key!);
    };
    const timer = setTimeout(
      () => done(new Error(`no SSH answer from ${host}:${port}`)),
      timeoutMs,
    );
    sock.on("error", (e) => done(new Error(`${host}:${port}: ${e.message}`)));
    sock.on("connect", () => {
      sock.write("SSH-2.0-E20E-Hub_hostkey\r\n");
      sock.write(packet(kexinit()));
    });
    sock.on("data", (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      if (buf.length > 1024 * 1024)
        return done(new Error("SSH reply too large"));
      try {
        // The server may send other lines before its version line.
        while (!versionSeen) {
          const nl = buf.indexOf("\n");
          if (nl < 0) return;
          const line = buf.subarray(0, nl).toString().trim();
          buf = buf.subarray(nl + 1);
          if (line.startsWith("SSH-")) {
            if (!/^SSH-(2\.0|1\.99)-/.test(line))
              return done(
                new Error(`not an SSH 2 server: ${line.slice(0, 60)}`),
              );
            versionSeen = true;
          }
        }
        while (buf.length >= 5) {
          const len = buf.readUInt32BE(0);
          if (len > 256 * 1024) return done(new Error("bad SSH packet"));
          if (buf.length < 4 + len) return;
          const pad = buf[4]!;
          const payload = buf.subarray(5, 4 + len - pad);
          buf = buf.subarray(4 + len);
          const kind = payload[0];
          if (kind === 20 && !sentInit) {
            sentInit = true;
            const { publicKey } = generateKeyPairSync("x25519");
            const jwk = publicKey.export({ format: "jwk" });
            const q = Buffer.from(String(jwk.x), "base64url");
            sock.write(packet(Buffer.concat([Buffer.from([30]), str(q)])));
          } else if (kind === 31) {
            return done(null, hostKeyFrom(payload, host, port));
          } else if (kind === 1) {
            return done(new Error("the SSH server closed the connection"));
          }
          // 2 (ignore), 4 (debug), 53 (banner) and others: skip.
        }
      } catch (e) {
        done(e as Error);
      }
    });
    sock.on("close", () =>
      done(new Error(`${host}:${port} closed the connection`)),
    );
  });
}
