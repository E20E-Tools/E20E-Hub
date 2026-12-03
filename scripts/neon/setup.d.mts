// Types for setup.mjs.
export function adminUrl(env?: Record<string, string | undefined>): string;
export function setup(url: string, options?: { files?: string }): Promise<void>;
