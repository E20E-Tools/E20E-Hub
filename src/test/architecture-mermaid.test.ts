import { describe, expect, it } from "vitest";
import mermaid from "mermaid";
import { buildSnapshotData, erDiagram } from "@/lib/architecture.shared";

// The real Mermaid parser (not mocked) accepts the ER text the Architecture tab draws.
describe("live snapshot ER diagram syntax", () => {
  const data = buildSnapshotData({
    catalog: {
      tables: [],
      postgres: null,
      foreignKeys: [
        {
          name: "user_roles_user_id_fkey",
          fromSchema: "public",
          fromTable: "user_roles",
          fromColumns: ["user_id"],
          toSchema: "auth",
          toTable: "users",
          toColumns: ["id"],
        },
        {
          name: "live_chat_messages_reply_to_fkey",
          fromSchema: "public",
          fromTable: "live_chat_messages",
          fromColumns: ["reply_to", "chat_id"],
          toSchema: "public",
          toTable: "live_chat_messages",
          toColumns: ["id", "chat_id"],
        },
      ],
    },
    env: {},
    now: new Date(),
  });

  it("parses relations, including schema-qualified and self references", async () => {
    await expect(mermaid.parse(erDiagram(data))).resolves.toBeTruthy();
  });

  it("parses the placeholder used when there are no foreign keys", async () => {
    const empty = erDiagram({
      ...data,
      database: { ...data.database, foreignKeys: [] },
    });
    await expect(mermaid.parse(empty)).resolves.toBeTruthy();
  });

  it("really checks the syntax", async () => {
    await expect(mermaid.parse("erDiagram\n  a ||--o{ : x")).rejects.toThrow();
  });
});
