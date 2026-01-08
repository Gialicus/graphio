import { test, describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { FileStorage } from "@graphio/storage-file";
import { type Vertex, type Edge } from "@graphio/core";

const TEST_DB_DIR = path.join(process.cwd(), "test-db");

describe("FileStorage", () => {
  let storage: FileStorage;

  beforeEach(async () => {
    storage = new FileStorage(TEST_DB_DIR);
    await storage.init();
  });

  afterEach(async () => {
    await fs.rm(TEST_DB_DIR, { recursive: true, force: true });
  });

  test("addVertex and getVertex persistence", async () => {
    const v: Vertex = {
      id: "v1",
      label: "person",
      properties: { name: "Alice" },
    };
    await storage.addVertex(v);

    // Verify current instance
    const result1 = await storage.getVertex("v1");
    assert.deepStrictEqual(result1, v);

    // Verify persistence by creating a new instance
    const storage2 = new FileStorage(TEST_DB_DIR);
    await storage2.init();
    const result2 = await storage2.getVertex("v1");
    assert.deepStrictEqual(result2, v);
  });

  test("addEdge and getEdge persistence", async () => {
    const e: Edge = { from: "v1", to: "v2", label: "knows" };
    await storage.addEdge(e);

    const result = await storage.getEdge("v1", "v2");
    assert.deepStrictEqual(result, e);

    const storage2 = new FileStorage(TEST_DB_DIR);
    await storage2.init();
    const result2 = await storage2.getEdge("v1", "v2");
    assert.deepStrictEqual(result2, e);
  });

  test("getEdgesByFrom", async () => {
    await storage.addEdge({ from: "v1", to: "v2", label: "knows" });
    await storage.addEdge({ from: "v1", to: "v3", label: "likes" });
    await storage.addEdge({ from: "v2", to: "v3", label: "knows" });

    const results: Edge[] = [];
    for await (const edge of storage.getEdgesByFrom("v1")) {
      results.push(edge);
    }

    assert.strictEqual(results.length, 2);
    assert.ok(results.some((e) => e.to === "v2"));
    assert.ok(results.some((e) => e.to === "v3"));
  });

  test("getVertexIds with filter", async () => {
    await storage.addVertex({ id: "1", label: "A", properties: {} });
    await storage.addVertex({ id: "2", label: "B", properties: {} });

    const ids: string[] = [];
    for await (const id of storage.getVertexIds((v) => v.label === "B")) {
      ids.push(id);
    }

    assert.strictEqual(ids.length, 1);
    assert.strictEqual(ids[0], "2");
  });
});
