import { mkdir, writeFile, rename, stat, copyFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { createWriteStream } from "node:fs";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
const repo = "Xenova/paraphrase-multilingual-MiniLM-L12-v2";
const info = await (
  await fetch("https://huggingface.co/api/models/" + repo + "/revision/2c4055b?blobs=true")
).json();
if (!/^[a-f0-9]{40}$/.test(info.sha)) throw new Error("Missing model revision");
const dir = fileURLToPath(new URL("../.local/models/minilm/", import.meta.url));
await mkdir(path.join(dir, "onnx"), { recursive: true });
// Only reuse model bytes matching the upstream digest for this revision.
async function matches(file, digest) {
  if (!digest) return false;
  try {
    const hash = createHash("sha256");
    for await (const chunk of createReadStream(file)) hash.update(chunk);
    return hash.digest("hex") === digest;
  } catch { return false; }
}
for (const name of [
  "config.json",
  "tokenizer.json",
  "tokenizer_config.json",
  "onnx/model_quantized.onnx",
]) {
  const target = path.join(dir, name);
  if ((await stat(target).catch(() => null))?.size) continue;
  const digest = info.siblings?.find(x => x.rfilename === name)?.lfs?.sha256;
  const cache = process.env.VERCEL === "1" && /^[0-9a-f]{64}$/.test(digest || "")
    ? path.resolve("node_modules/.cache/hub-model", digest) : null;
  if (cache && await matches(cache, digest)) {
    try {
      await copyFile(cache, target + ".part");
      await rename(target + ".part", target);
      console.log("Reused verified model");
      continue;
    } catch { /* Cache writes are optional. */ }
  }
  const response = await fetch(
    "https://huggingface.co/" + repo + "/resolve/" + info.sha + "/" + name,
  );
  if (!response.ok)
    throw new Error("Model download failed: " + response.status + " " + name);
  await pipeline(
    Readable.fromWeb(response.body),
    createWriteStream(target + ".part"),
  );
  if (cache && !await matches(target + ".part", digest)) throw Error("Model integrity mismatch");
  await rename(target + ".part", target);
  if (cache) {
    try { await mkdir(path.dirname(cache), { recursive: true }); await copyFile(target, cache); }
    catch { console.warn("Model cache unavailable"); }
  }
}
await writeFile(path.join(dir, "revision.txt"), info.sha);
