// @vitest-environment node
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { withContentPackage, type BlobStore } from "../server/blobs";

function memoryStore(): BlobStore & { data: Map<string, Buffer> } {
  const data = new Map<string, Buffer>();
  return {
    data,
    async put(bucket, key, body) {
      data.set(`${bucket}/${key}`, body);
    },
    async get(bucket, key) {
      return data.get(`${bucket}/${key}`) ?? null;
    },
    async open(bucket, key) {
      const b = data.get(`${bucket}/${key}`);
      return b
        ? { body: new Blob([new Uint8Array(b)]).stream(), size: b.length }
        : null;
    },
    async remove(bucket, key) {
      data.delete(`${bucket}/${key}`);
    },
  };
}

async function packageDir() {
  const root = await mkdtemp(path.join(os.tmpdir(), "content-"));
  await mkdir(path.join(root, "library-assets", "products"), {
    recursive: true,
  });
  await writeFile(
    path.join(root, "library-assets", "products", "a.png"),
    "packaged",
  );
  await writeFile(path.join(root, "secret.txt"), "outside any bucket path");
  return root;
}

describe("built-in content package files", () => {
  it("serves a packaged file when the store does not have it", async () => {
    const store = withContentPackage(memoryStore(), await packageDir());
    expect(
      (await store.get("library-assets", "products/a.png"))?.toString(),
    ).toBe("packaged");
    const opened = await store.open("library-assets", "products/a.png");
    expect(opened?.size).toBe(8);
    expect(await new Response(opened!.body).text()).toBe("packaged");
    expect(
      await store.get("library-assets", "products/missing.png"),
    ).toBeNull();
  });

  it("prefers an uploaded file with the same name", async () => {
    const inner = memoryStore();
    const store = withContentPackage(inner, await packageDir());
    await store.put(
      "library-assets",
      "products/a.png",
      Buffer.from("uploaded"),
      "image/png",
    );
    expect(
      (await store.get("library-assets", "products/a.png"))?.toString(),
    ).toBe("uploaded");
  });

  it("never reads outside the package", async () => {
    const store = withContentPackage(memoryStore(), await packageDir());
    expect(await store.get("library-assets", "../secret.txt")).toBeNull();
    expect(await store.get("..", "secret.txt")).toBeNull();
    expect(await store.open("library-assets", "products")).toBeNull(); // a directory
  });
});
