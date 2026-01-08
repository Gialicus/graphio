import { test, describe } from "node:test";
import assert from "node:assert/strict";
import * as filter from "../../packages/core/src/steps/filter.ts";
import { type Vertex, type Edge, type QueryElement } from "@graphio/core";

describe("Steps: Filter", () => {
  const vertices: Vertex[] = [
    { id: "1", label: "person", properties: { name: "John", age: 30 } },
    { id: "2", label: "person", properties: { name: "Jane", age: 25 } },
    { id: "3", label: "company", properties: { name: "ACME" } },
  ];

  const edges: Edge[] = [{ from: "1", to: "2", label: "friend" }];

  test("filterHas filtra per proprietà", async () => {
    const source = (async function* () {
      yield* vertices;
    })();
    const results: Vertex[] = [];
    for await (const item of filter.filterHas(source, "name", "John")) {
      results.push(item as Vertex);
    }
    assert.strictEqual(results.length, 1);
    assert.strictEqual(results[0].properties.name, "John");
  });

  test("filterLabel filtra per label", async () => {
    const source = (async function* () {
      yield* vertices;
    })();
    const results: Vertex[] = [];
    for await (const item of filter.filterLabel(source, "company")) {
      results.push(item as Vertex);
    }
    assert.strictEqual(results.length, 1);
    assert.strictEqual(results[0].label, "company");
  });

  test("filterId filtra per ID", async () => {
    const source = (async function* () {
      yield* vertices;
    })();
    const results: Vertex[] = [];
    for await (const item of filter.filterId(source, "2")) {
      results.push(item as Vertex);
    }
    assert.strictEqual(results.length, 1);
    assert.strictEqual(results[0].id, "2");
  });

  test("filterDedup rimuove i duplicati", async () => {
    const source = (async function* () {
      yield vertices[0];
      yield vertices[0];
      yield vertices[1];
    })();
    const results: QueryElement[] = [];
    for await (const item of filter.filterDedup(source)) {
      results.push(item as QueryElement);
    }
    assert.strictEqual(results.length, 2);
  });
});
