import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { Graphio } from "../src/index";
import { InMemoryStorage } from "../../storage-memory/src/index";

describe("Graphio", () => {
  test("addVertex throws error if vertex already exists", async () => {
    const storage = new InMemoryStorage();
    const graph = new Graphio(storage);
    const v = { id: "1", label: "person", properties: {} };

    await graph.addVertex(v);
    await assert.rejects(async () => await graph.addVertex(v), {
      message: "Vertex 1 already exists",
    });
  });

  test("addEdge throws error if edge already exists", async () => {
    const storage = new InMemoryStorage();
    const graph = new Graphio(storage);
    const e = { from: "1", to: "2", label: "knows" };

    await graph.addEdge(e);
    await assert.rejects(async () => await graph.addEdge(e), {
      message: "Edge 1 -> 2 already exists",
    });
  });

  test("gremlin() returns a GremlinQuery instance", async () => {
    const storage = new InMemoryStorage();
    const graph = new Graphio(storage);
    const query = graph.gremlin();
    assert.ok(query);
    // Indirect verification that it is a GremlinQuery by checking for known methods
    assert.strictEqual(typeof query.V, "function");
  });
});
