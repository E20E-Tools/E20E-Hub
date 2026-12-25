import { connect } from "node:tls";
import { db } from "@/selfhost/server/db";
export async function probe() {
  const links = await db()<
    { name: string; url: string }[]
  >`select name,url from public.products order by sort_order limit 8`;
  return Promise.all(
    [{ name: "E20E", url: "https://www.e20e.tools/" }, ...links].map(
      async ({ name, url }) => {
        const start = Date.now();
        try {
          if (!url) return { name, code: 0, ms: 0, days: null };
          const u = new URL(url);
          if (
            u.protocol !== "https:" ||
            u.port ||
            u.username ||
            u.password ||
            !/^([a-z0-9-]+\.)?e20e\.tools$/i.test(u.hostname)
          )
            return { name, code: 0, ms: 0, days: null };
          const days = await new Promise<number>((resolve, reject) => {
            const socket = connect(
              {
                host: u.hostname,
                servername: u.hostname,
                port: 443,
                rejectUnauthorized: true,
              },
              () => {
                const date = socket.getPeerCertificate().valid_to;
                socket.end();
                resolve(Math.floor((Date.parse(date) - Date.now()) / 86400000));
              },
            );
            socket.setTimeout(3500, () => socket.destroy(Error("timeout")));
            socket.on("error", reject);
          });
          const res = await fetch(u.origin + "/", {
            method: "HEAD",
            redirect: "manual",
            signal: AbortSignal.timeout(4000),
          });
          return { name, code: res.status, ms: Date.now() - start, days };
        } catch {
          return { name, code: -1, ms: Date.now() - start, days: null };
        }
      },
    ),
  );
}
