import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { Graphio } from "../src/graph/graph.ts";
import { InMemoryStorage } from "../src/graph/memory.ts";

describe("Graphio", () => {
  test("addVertex lancia errore se il vertice esiste già", async () => {
    const storage = new InMemoryStorage();
    const graph = new Graphio(storage);
    const v = { id: "1", label: "person", properties: {} };
    
    await graph.addVertex(v);
    await assert.rejects(
      async () => await graph.addVertex(v),
      { message: "Vertex 1 already exists" }
    );
  });

  test("addEdge lancia errore se l'arco esiste già", async () => {
    const storage = new InMemoryStorage();
    const graph = new Graphio(storage);
    const e = { from: "1", to: "2", label: "knows" };
    
    await graph.addEdge(e);
    await assert.rejects(
      async () => await graph.addEdge(e),
      { message: "Edge 1 -> 2 already exists" }
    );
  });

  test("getVertex e getEdge delegano allo storage", async () => {
    const storage = new InMemoryStorage();
    const graph = new Graphio(storage);
    const v = { id: "1", label: "person", properties: {} };
    const e = { from: "1", to: "2", label: "knows" };
    
    await graph.addVertex(v);
    await graph.addEdge(e);
    
    const vertex = await graph.getVertex("1");
    const edge = await graph.getEdge("1", "2");
    
    assert.deepStrictEqual(vertex, v);
    assert.deepStrictEqual(edge, e);
  });

  test("gremlin() ritorna un'istanza di GremlinQuery", async () => {
    const storage = new InMemoryStorage();
    const graph = new Graphio(storage);
    const query = graph.gremlin();
    assert.ok(query);
    // Verifica indiretta che sia una GremlinQuery tramite la presenza di metodi noti
    assert.strictEqual(typeof query.V, "function");
  });
});
