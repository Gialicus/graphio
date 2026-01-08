import { test, describe, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { InMemoryStorage } from "@graphio/storage-memory";
import * as traversal from "../../packages/core/src/steps/traversal.ts";
import { type Edge, type Vertex } from "@graphio/core";

describe("Steps: Traversal", () => {
  let storage: InMemoryStorage;

  beforeEach(async () => {
    storage = new InMemoryStorage();
    await storage.addVertex({
      id: "1",
      label: "person",
      properties: { name: "John" },
    });
    await storage.addVertex({
      id: "2",
      label: "person",
      properties: { name: "Jane" },
    });
    await storage.addVertex({
      id: "3",
      label: "person",
      properties: { name: "Bob" },
    });
    await storage.addEdge({ from: "1", to: "2", label: "friend" });
    await storage.addEdge({ from: "2", to: "3", label: "friend" });
  });

  test("traverseOut attraversa gli archi uscenti", async () => {
    const source: AsyncIterable<Vertex> = (async function* () {
      yield (await storage.getVertex("1")) as Vertex;
    })();

    const results: Vertex[] = [];
    for await (const v of traversal.traverseOut(storage, source, "friend")) {
      results.push(v);
    }

    assert.strictEqual(results.length, 1);
    assert.strictEqual(results[0].id, "2");
  });

  test("traverseIn attraversa gli archi entranti", async () => {
    const source: AsyncIterable<Vertex> = (async function* () {
      yield (await storage.getVertex("2")) as Vertex;
    })();

    const results: Vertex[] = [];
    for await (const v of traversal.traverseIn(storage, source, "friend")) {
      results.push(v);
    }

    assert.strictEqual(results.length, 1);
    assert.strictEqual(results[0].id, "1");
  });

  test("traverseBoth attraversa in entrambe le direzioni", async () => {
    const source: AsyncIterable<Vertex> = (async function* () {
      yield (await storage.getVertex("2")) as Vertex;
    })();

    const results: Vertex[] = [];
    for await (const v of traversal.traverseBoth(storage, source, "friend")) {
      results.push(v);
    }

    assert.strictEqual(results.length, 2);
    const ids = results.map((r) => r.id);
    assert.ok(ids.includes("1"));
    assert.ok(ids.includes("3"));
  });

  test("getOutEdges recupera gli archi uscenti", async () => {
    const source: AsyncIterable<Vertex> = (async function* () {
      yield (await storage.getVertex("1")) as Vertex;
    })();

    const results: Edge[] = [];
    for await (const e of traversal.getOutEdges(storage, source, "friend")) {
      results.push(e);
    }

    assert.strictEqual(results.length, 1);
    assert.strictEqual(results[0].to, "2");
  });

  test("getInVertices recupera i vertici di destinazione degli archi", async () => {
    const edges = storage.getEdges();
    const results: Vertex[] = [];
    for await (const v of traversal.getInVertices(storage, edges)) {
      results.push(v);
    }

    assert.strictEqual(results.length, 2);
    const ids = results.map((r) => r.id);
    assert.ok(ids.includes("2"));
    assert.ok(ids.includes("3"));
  });
});
