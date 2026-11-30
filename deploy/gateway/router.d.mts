import type { Socket, NetConnectOpts } from "node:net";

export const MAX_PEEK: number;
export const FIRST_BYTES_MS: number;
export type Peek = { need?: true; bad?: true; name?: string | null };
export function cleanName(raw: unknown): string | null;
export function parseSni(buf: Buffer): Peek;
export function parseHttpHost(buf: Buffer): Peek;
export function proxyHeader(socket: Socket): string;
export function askSite(upstream: string, name: string): Promise<"yes" | "no" | "error">;
export function parseSites(text: string): Map<string, string>;
export type Resolver = {
  resolve(name: string): Promise<string | null>;
  table(): Record<string, string>;
};
export function createResolver(opts: {
  sites: () => Map<string, string>;
  ask?: (upstream: string, name: string) => Promise<"yes" | "no" | "error">;
  now?: () => number;
  log?: (message: string) => void;
  stateFile?: string;
}): Resolver;
export function handleConnection(
  socket: Socket,
  kind: "tls" | "http",
  opts: {
    resolver: Resolver;
    sites: () => Map<string, string>;
    upstreamPort: number;
    connect?: (opts: NetConnectOpts) => Socket;
  },
): void;
