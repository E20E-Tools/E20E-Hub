// @vitest-environment node
// The gateway of several sites on one server (deploy/gateway/router.mjs): it reads only the name
// of each connection and passes the connection, unchanged, to the site that owns the name.
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import tls from "node:tls";
import { afterEach, describe, expect, it } from "vitest";
import {
  MAX_PEEK,
  createResolver,
  handleConnection,
  parseHttpHost,
  parseSites,
  parseSni,
  proxyHeader,
} from "../../../deploy/gateway/router.mjs";

const cleanups: (() => void)[] = [];
afterEach(() => {
  while (cleanups.length) cleanups.pop()!();
});

function listen(server: net.Server): Promise<number> {
  cleanups.push(() => server.close());
  return new Promise((r) =>
    server.listen(0, "127.0.0.1", () =>
      r((server.address() as net.AddressInfo).port),
    ),
  );
}

/** The first bytes a real TLS client sends (its ClientHello). */
async function clientHello(servername?: string): Promise<Buffer> {
  let got: (b: Buffer) => void = () => {};
  const first = new Promise<Buffer>((r) => (got = r));
  const port = await listen(
    net.createServer((s) => {
      s.once("data", (d: Buffer) => {
        got(d);
        s.destroy();
      });
    }),
  );
  const c = tls.connect({
    host: "127.0.0.1",
    port,
    ...(servername ? { servername } : {}),
  });
  c.on("error", () => {});
  const hello = await first;
  c.destroy();
  return hello;
}

/** The handshake of `hello` split into two TLS records. */
function twoRecords(hello: Buffer): Buffer {
  const body = hello.subarray(5);
  const cut = 40;
  const rec = (b: Buffer) =>
    Buffer.concat([
      Buffer.from([0x16, 0x03, 0x01, b.length >> 8, b.length & 255]),
      b,
    ]);
  return Buffer.concat([rec(body.subarray(0, cut)), rec(body.subarray(cut))]);
}

describe("parseSni", () => {
  it("reads the server name of a real ClientHello", async () => {
    expect(parseSni(await clientHello("Site-A.Example.Test"))).toEqual({
      name: "site-a.example.test",
    });
  });
  it("waits for the rest when it arrives in pieces", async () => {
    const hello = await clientHello("a.example.test");
    for (let i = 0; i < hello.length; i++)
      expect(parseSni(hello.subarray(0, i))).toEqual({ need: true });
    expect(parseSni(hello)).toEqual({ name: "a.example.test" });
  });
  it("puts a ClientHello split over two records together", async () => {
    expect(parseSni(twoRecords(await clientHello("b.example.test")))).toEqual({
      name: "b.example.test",
    });
  });
  it("has no name without SNI", async () => {
    // Node sends no server name for an IP address.
    expect(parseSni(await clientHello())).toEqual({ name: null });
  });
  it("refuses what is not TLS, and anything too large", () => {
    expect(parseSni(Buffer.from("GET / HTTP/1.1\r\n\r\n"))).toEqual({
      bad: true,
    });
    expect(parseSni(Buffer.from([0x16, 0x03, 0x01, 0xff, 0xff]))).toEqual({
      bad: true,
    });
    // A handshake that claims to be longer than the peek limit.
    const big = Buffer.from([
      0x16, 0x03, 0x01, 0x00, 0x04, 0x01, 0x10, 0x00, 0x00,
    ]);
    expect(parseSni(big)).toEqual({ bad: true });
    expect(parseSni(Buffer.alloc(MAX_PEEK, 0x16))).toEqual({ bad: true });
  });
  it("refuses lengths that point past the end", async () => {
    const hello = Buffer.from(await clientHello("a.example.test"));
    hello.writeUInt16BE(0xffff, 5 + 4 + 2 + 32 + 1 + hello[5 + 4 + 2 + 32]!); // cipher suites length
    expect(parseSni(hello).name ?? null).toBeNull();
  });
});

describe("parseHttpHost", () => {
  const req = (s: string) => Buffer.from(s);
  it("reads the Host header, without the port", () => {
    expect(
      parseHttpHost(
        req(
          "GET /x HTTP/1.1\r\nUser-Agent: t\r\nHost: B.Example.Test:8080\r\n\r\n",
        ),
      ),
    ).toEqual({
      name: "b.example.test",
    });
  });
  it("waits for the end of the head", () => {
    expect(parseHttpHost(req("GET / HTTP/1.1\r\nHost: a"))).toEqual({
      need: true,
    });
    expect(parseHttpHost(req("GE"))).toEqual({ need: true });
  });
  it("refuses what is not an HTTP request, and an endless head", () => {
    expect(parseHttpHost(Buffer.from([0x16, 0x03, 0x01, 0x00]))).toEqual({
      bad: true,
    });
    expect(parseHttpHost(req("hello world\r\n\r\n"))).toEqual({ bad: true });
    expect(
      parseHttpHost(req(`GET / HTTP/1.1\r\nX: ${"a".repeat(MAX_PEEK)}`)),
    ).toEqual({ bad: true });
  });
  it("has no name without a usable Host", () => {
    expect(parseHttpHost(req("GET / HTTP/1.0\r\n\r\n"))).toEqual({
      name: null,
    });
    expect(
      parseHttpHost(req("GET / HTTP/1.1\r\nHost: bad_name!\r\n\r\n")),
    ).toEqual({ name: null });
  });
});

it("parseSites reads the sites file", () => {
  const s = parseSites(
    "# sites\na site-a\nb  site-b # comment\nBAD x\nc\ntech-radar--main radar-main-caddy /_selfhost/tls/allowed\nd site-d no-slash\n",
  );
  const probe = "/api/selfhost/tls/allowed";
  expect([...s]).toEqual([
    ["a", { upstream: "site-a", probe }],
    ["b", { upstream: "site-b", probe }],
    [
      "tech-radar--main",
      { upstream: "radar-main-caddy", probe: "/_selfhost/tls/allowed" },
    ],
  ]);
});

it("proxyHeader names the visitor", () => {
  const s = {
    remoteAddress: "::ffff:203.0.113.7",
    localAddress: "::ffff:172.18.0.2",
    remotePort: 5555,
    localPort: 8443,
  };
  expect(proxyHeader(s as unknown as net.Socket)).toBe(
    "PROXY TCP4 203.0.113.7 172.18.0.2 5555 8443\r\n",
  );
  expect(proxyHeader({} as unknown as net.Socket)).toBe("PROXY UNKNOWN\r\n");
});

describe("createResolver", () => {
  type Answer = "yes" | "no" | "error";
  function setup(
    answers: Record<string, Record<string, Answer>>,
    stateFile?: string,
  ) {
    let t = 1_000_000;
    const asked: string[] = [];
    const target = (s: string) => ({
      upstream: `site-${s}`,
      probe: "/api/selfhost/tls/allowed",
    });
    const sites = new Map(Object.keys(answers).map((s) => [s, target(s)]));
    const r = createResolver({
      sites: () => sites,
      ask: async ({ upstream }, name) => {
        asked.push(`${upstream}:${name}`);
        return answers[upstream.replace(/^site-/, "")]?.[name] ?? "no";
      },
      now: () => t,
      log: () => {},
      ...(stateFile ? { stateFile } : {}),
    });
    return {
      r,
      asked,
      sites,
      target,
      answers,
      tick: (ms: number) => (t += ms),
    };
  }

  it("routes a name to the one site that approves it, and asks once", async () => {
    const { r, asked } = setup({ a: { "a.test": "yes" }, b: {} });
    const [x, y] = await Promise.all([
      r.resolve("a.test"),
      r.resolve("a.test"),
    ]);
    expect([x, y]).toEqual(["a", "a"]);
    expect(asked.sort()).toEqual(["site-a:a.test", "site-b:a.test"]);
    expect(await r.resolve("a.test")).toBe("a");
    expect(asked).toHaveLength(2); // cached
  });

  it("a name nobody approves goes nowhere (and is not asked again at once)", async () => {
    const { r, asked } = setup({ a: {} });
    expect(await r.resolve("x.test")).toBeNull();
    expect(await r.resolve("x.test")).toBeNull();
    expect(asked).toHaveLength(1);
  });

  it("the first site keeps a name: a second one cannot take it over", async () => {
    const { r, answers, tick } = setup({ a: { "shop.test": "yes" }, b: {} });
    expect(await r.resolve("shop.test")).toBe("a");
    answers["b"]!["shop.test"] = "yes"; // site b's admin sets the same address
    tick(120_000);
    expect(await r.resolve("shop.test")).toBe("a");
    // Once a lets it go, the name is free for b.
    answers["a"]!["shop.test"] = "no";
    tick(120_000);
    expect(await r.resolve("shop.test")).toBe("b");
  });

  it("a name two sites claim at once is not served", async () => {
    const { r } = setup({
      a: { "both.test": "yes" },
      b: { "both.test": "yes" },
    });
    expect(await r.resolve("both.test")).toBeNull();
  });

  it("a stopped site keeps its names", async () => {
    const { r, answers, tick } = setup({ a: { "a.test": "yes" }, b: {} });
    expect(await r.resolve("a.test")).toBe("a");
    answers["a"]!["a.test"] = "error";
    tick(120_000);
    expect(await r.resolve("a.test")).toBe("a");
  });

  it("forgets the names of a removed site", async () => {
    const { r, sites, target, answers, tick } = setup({
      a: { "a.test": "yes" },
    });
    expect(await r.resolve("a.test")).toBe("a");
    sites.delete("a");
    sites.set("b", target("b"));
    answers["b"] = { "a.test": "yes" };
    tick(1);
    expect(await r.resolve("a.test")).toBe("b");
  });

  it("keeps the table across restarts", async () => {
    const file = path.join(
      fs.mkdtempSync(path.join(os.tmpdir(), "gw-")),
      "routes.json",
    );
    const one = setup({ a: { "a.test": "yes" }, b: {} }, file);
    expect(await one.r.resolve("a.test")).toBe("a");
    expect(JSON.parse(fs.readFileSync(file, "utf8"))).toEqual({
      routes: { "a.test": "a" },
    });
    // After a restart, with site a down: its name still goes to it.
    const two = setup(
      { a: { "a.test": "error" }, b: { "a.test": "yes" } },
      file,
    );
    expect(two.r.table()).toEqual({ "a.test": "a" });
    expect(await two.r.resolve("a.test")).toBe("a");
  });
});

describe("handleConnection", () => {
  async function gateway(
    kind: "tls" | "http",
    route: Record<string, string>,
    upstreamPort: number,
  ) {
    const sites = () =>
      new Map(
        Object.values(route).map((s) => [
          s,
          { upstream: "127.0.0.1", probe: "/api/selfhost/tls/allowed" },
        ]),
      );
    const resolver = {
      resolve: async (n: string) => route[n] ?? null,
      table: () => ({}),
    };
    return listen(
      net.createServer((s) =>
        handleConnection(s, kind, { resolver, sites, upstreamPort }),
      ),
    );
  }
  /** A site's Caddy: records what arrives. */
  async function site() {
    const got: Buffer[] = [];
    let first: () => void = () => {};
    const arrived = new Promise<void>((r) => (first = r));
    const port = await listen(
      net.createServer((s) => {
        s.on("data", (d: Buffer) => {
          got.push(d);
          first();
        });
      }),
    );
    return { port, arrived, text: () => Buffer.concat(got) };
  }
  function exchange(port: number, data: string | Buffer): Promise<string> {
    return new Promise((resolve) => {
      const c = net.connect(port, "127.0.0.1", () =>
        c.write(typeof data === "string" ? Buffer.from(data, "latin1") : data),
      );
      const out: Buffer[] = [];
      c.on("data", (d) => out.push(d));
      c.on("close", () => resolve(Buffer.concat(out).toString()));
      c.on("error", () => {});
    });
  }

  it("passes a TLS connection on unchanged, after a PROXY line", async () => {
    const up = await site();
    const port = await gateway("tls", { "a.example.test": "a" }, up.port);
    const c = tls.connect({
      host: "127.0.0.1",
      port,
      servername: "a.example.test",
    });
    c.on("error", () => {});
    cleanups.push(() => c.destroy());
    await up.arrived;
    const text = up.text();
    const line = text.subarray(0, text.indexOf("\r\n") + 2).toString();
    expect(line).toMatch(/^PROXY TCP4 127\.0\.0\.1 127\.0\.0\.1 \d+ \d+\r\n$/);
    expect(parseSni(text.subarray(line.length))).toEqual({
      name: "a.example.test",
    });
  });

  it("passes plain HTTP on by its Host", async () => {
    const up = await site();
    const port = await gateway("http", { "b.example.test": "b" }, up.port);
    const c = net.connect(port, "127.0.0.1", () =>
      c.write("GET /x HTTP/1.1\r\nHost: b.example.test\r\n\r\n"),
    );
    cleanups.push(() => c.destroy());
    await up.arrived;
    expect(up.text().toString()).toMatch(
      /^PROXY TCP4 [^\r]+\r\nGET \/x HTTP\/1\.1\r\nHost: b\.example\.test\r\n\r\n$/,
    );
  });

  it("answers 404 for an unknown name and 503 for a stopped site", async () => {
    const closed = await listen(net.createServer());
    cleanups.pop()!(); // closed again: nothing listens there
    const port = await gateway("http", { "down.test": "down" }, closed);
    expect(
      await exchange(port, "GET / HTTP/1.1\r\nHost: nowhere.test\r\n\r\n"),
    ).toMatch(/^HTTP\/1\.1 404 /);
    expect(
      await exchange(port, "GET / HTTP/1.1\r\nHost: down.test\r\n\r\n"),
    ).toMatch(/^HTTP\/1\.1 503 /);
    expect(await exchange(port, "\x16\x03\x01\x00\x05hello")).toMatch(
      /^HTTP\/1\.1 400 /,
    );
  });

  it("closes a TLS connection without a known name", async () => {
    const up = await site();
    const port = await gateway("tls", {}, up.port);
    expect(await exchange(port, await clientHello("nowhere.test"))).toBe("");
  });
});
