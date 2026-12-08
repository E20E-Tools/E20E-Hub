export function keygen(): { publicKey: string; privateKey: string };
export function encryptFile(
  input: string,
  output: string,
  publicKey: string,
): Promise<void>;
export function decryptFile(
  input: string,
  output: string,
  privateKey: string,
): Promise<void>;
export function encryptDir(
  dir: string,
  publicKey: string,
  now?: number,
): Promise<number>;
export function currentPublicKey(
  env?: string,
  file?: string,
): Promise<string | null>;
export function decryptDir(folder: string, privateKey: string): Promise<number>;
