import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";
import { nitro } from "nitro/vite";
import { fileURLToPath } from "node:url";

// Optional Neon backend (src/selfhost; see src/selfhost/neon/register.ts): with
// EAHUB_BACKEND=neon at build time, supabase-js is replaced by the Postgres adapter and the
// server entry becomes src/selfhost/neon/server.ts. Unset, the build is exactly as before.
const neon = process.env["EAHUB_BACKEND"]?.trim().toLowerCase() === "neon";
if (neon) {
  // The browser talks to this app only; these are placeholders the client code requires.
  process.env["VITE_SUPABASE_URL"] ||= "selfhost";
  process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ||= "selfhost-anon";
}

export default defineConfig(({ command }) => ({
  server: {
    host: "127.0.0.1",
    port: 4175,
    strictPort: true,
    fs: {
      deny: [
        ".env",
        ".env.*",
        "**/.local/**",
        "**/local-backend/**",
        "**/.git/**",
        "**/*.{pem,crt}",
      ],
    },
  },
  resolve: {
    dedupe: ["react", "react-dom"],
    ...(neon
      ? {
          alias: {
            "@supabase/supabase-js": fileURLToPath(
              new URL("./src/selfhost/supabase-js/index.ts", import.meta.url),
            ),
          },
        }
      : {}),
  },
  plugins: [
    tsconfigPaths(),
    tailwind(),
    tanstackStart({
      server: { entry: neon ? "selfhost/neon/server" : "server" },
    }),
    react(),
    ...(command === "build"
      ? [
          nitro({
            preset: process.env["VERCEL"] ? "vercel" : "node-server",
            // Vercel image optimizer for library uploads (see optimizedImage in catalog.functions).
            vercel: {
              config: {
                version: 3,
                images: {
                  sizes: [256, 640, 1080],
                  domains: [],
                  formats: ["image/webp"],
                  minimumCacheTTL: 86400,
                  remotePatterns: [
                    {
                      protocol: "https",
                      hostname: "**.supabase.co",
                      pathname: "/storage/v1/object/**",
                    },
                  ],
                },
              },
            },
          }),
        ]
      : []),
  ],
}));
