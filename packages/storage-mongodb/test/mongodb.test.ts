import { test, describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { MongoDBStorage } from "../src/index";
import { type Vertex, type Edge } from "../../core/src/index";

// To run these tests, you need a running MongoDB instance.
// Default to localhost if not specified.
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017";
const DB_NAME = "graphio_test_db";

describe("MongoDBStorage", { skip: !process.env.RUN_MONGODB_TESTS }, () => {
  let storage: MongoDBStorage;

  beforeEach(async () => {
    storage = new MongoDBStorage(MONGO_URI, DB_NAME);
    await storage.init();
    // Clear collections before each test
    const db = (storage as any).db;
    await db.collection("vertices").deleteMany({});
    await db.collection("edges").deleteMany({});
  });

  afterEach(async () => {
    await storage.close();
  });

  test("addVertex and getVertex", async () => {
    const v: Vertex = {
      id: "v1",
      label: "person",
      properties: { name: "Alice" },
    };
    await storage.addVertex(v);

    const result = await storage.getVertex("v1");
    assert.deepStrictEqual(result, v);
  });

  test("addEdge and getEdge", async () => {
    // Need vertices for some storage types, although MongoDB doesn't strictly require it
    // unless we had strict validation.
    const e: Edge = { from: "v1", to: "v2", label: "knows" };
    await storage.addEdge(e);

    const result = await storage.getEdge("v1", "v2");
    assert.deepStrictEqual(result, e);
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
