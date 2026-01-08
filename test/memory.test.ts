import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { InMemoryStorage } from "../src/graph/memory.ts";
import { type Vertex, type Edge } from "../src/graph/graph.ts";

describe("InMemoryStorage", () => {
  test("addVertex e getVertex", async () => {
    const storage = new InMemoryStorage();
    const v: Vertex = { id: "v1", label: "person", properties: { name: "Alice" } };
    
    await storage.addVertex(v);
    const result = await storage.getVertex("v1");
    
    assert.deepStrictEqual(result, v);
  });

  test("getVertex ritorna undefined per ID inesistente", async () => {
    const storage = new InMemoryStorage();
    const result = await storage.getVertex("non-existent");
    assert.strictEqual(result, undefined);
  });

  test("addEdge e getEdge", async () => {
    const storage = new InMemoryStorage();
    const e: Edge = { from: "v1", to: "v2", label: "knows" };
    
    await storage.addEdge(e);
    const result = await storage.getEdge("v1", "v2");
    
    assert.deepStrictEqual(result, e);
  });

  test("addEdge evita duplicati identici", async () => {
    const storage = new InMemoryStorage();
    const e: Edge = { from: "v1", to: "v2", label: "knows" };
    
    await storage.addEdge(e);
    await storage.addEdge(e);
    
    let count = 0;
    for await (const edge of storage.getEdges()) {
      count++;
    }
    assert.strictEqual(count, 1);
  });

  test("getEdgesByFrom utilizza l'indice outEdges", async () => {
    const storage = new InMemoryStorage();
    const e1: Edge = { from: "v1", to: "v2", label: "knows" };
    const e2: Edge = { from: "v1", to: "v3", label: "likes" };
    
    await storage.addEdge(e1);
    await storage.addEdge(e2);
    
    const results: Edge[] = [];
    for await (const edge of storage.getEdgesByFrom("v1")) {
      results.push(edge);
    }
    
    assert.strictEqual(results.length, 2);
    assert.ok(results.some(e => e.to === "v2"));
    assert.ok(results.some(e => e.to === "v3"));
  });

  test("getEdgesByTo utilizza l'indice inEdges", async () => {
    const storage = new InMemoryStorage();
    const e1: Edge = { from: "v1", to: "v2", label: "knows" };
    const e2: Edge = { from: "v3", to: "v2", label: "likes" };
    
    await storage.addEdge(e1);
    await storage.addEdge(e2);
    
    const results: Edge[] = [];
    for await (const edge of storage.getEdgesByTo("v2")) {
      results.push(edge);
    }
    
    assert.strictEqual(results.length, 2);
    assert.ok(results.some(e => e.from === "v1"));
    assert.ok(results.some(e => e.from === "v3"));
  });

  test("getVertices con filtro", async () => {
    const storage = new InMemoryStorage();
    await storage.addVertex({ id: "1", label: "A", properties: {} });
    await storage.addVertex({ id: "2", label: "B", properties: {} });
    
    const results: Vertex[] = [];
    for await (const v of storage.getVertices(v => v.label === "A")) {
      results.push(v);
    }
    
    assert.strictEqual(results.length, 1);
    assert.strictEqual(results[0].id, "1");
  });
});
