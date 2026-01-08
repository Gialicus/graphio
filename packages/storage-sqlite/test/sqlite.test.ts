import { test, describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { SQLiteStorage } from "../src/index";
import { type Vertex, type Edge } from "../../core/src/index";

const TEST_DB_FILE = path.join(process.cwd(), "test-database.db");

describe("SQLiteStorage", () => {
  let storage: SQLiteStorage;

  beforeEach(async () => {
    storage = new SQLiteStorage(TEST_DB_FILE);
    await storage.init();
  });

  afterEach(async () => {
    await storage.close();
    try {
      await fs.rm(TEST_DB_FILE);
    } catch {
      // Ignore if file doesn't exist
    }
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
    await storage.close();
    const storage2 = new SQLiteStorage(TEST_DB_FILE);
    await storage2.init();
    const result2 = await storage2.getVertex("v1");
    assert.deepStrictEqual(result2, v);
    await storage2.close();
  });

  test("addEdge and getEdge persistence", async () => {
    // Add vertices first due to FK constraints
    await storage.addVertex({ id: "v1", label: "person", properties: {} });
    await storage.addVertex({ id: "v2", label: "person", properties: {} });

    const e: Edge = { from: "v1", to: "v2", label: "knows" };
    await storage.addEdge(e);

    const result = await storage.getEdge("v1", "v2");
    assert.deepStrictEqual(result, e);

    await storage.close();
    const storage2 = new SQLiteStorage(TEST_DB_FILE);
    await storage2.init();
    const result2 = await storage2.getEdge("v1", "v2");
    assert.deepStrictEqual(result2, e);
    await storage2.close();
  });

  test("getEdgesByFrom", async () => {
    await storage.addVertex({ id: "v1", label: "person", properties: {} });
    await storage.addVertex({ id: "v2", label: "person", properties: {} });
    await storage.addVertex({ id: "v3", label: "person", properties: {} });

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
