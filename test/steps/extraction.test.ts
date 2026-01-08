import { test, describe } from "node:test";
import assert from "node:assert/strict";
import * as extraction from "../../packages/core/src/steps/extraction.ts";
import { type QueryElement, type Vertex } from "@graphio/core";

describe("Steps: Extraction", () => {
  const vertices: Vertex[] = [
    { id: "1", label: "person", properties: { name: "John", age: 30 } },
    { id: "2", label: "person", properties: { name: "Jane", age: 25 } },
  ];

  test("extractValues estrae i valori delle proprietà", async () => {
    const source = (async function* () {
      yield* vertices;
    })();
    const results: QueryElement[] = [];
    for await (const val of extraction.extractValues(source, "name")) {
      results.push(val);
    }
    assert.strictEqual(results.length, 2);
    assert.ok(results.includes("John"));
    assert.ok(results.includes("Jane"));
  });

  test("extractIds estrae gli ID", async () => {
    const source = (async function* () {
      yield* vertices;
    })();
    const results: string[] = [];
    for await (const id of extraction.extractIds(source)) {
      results.push(id as string);
    }
    assert.strictEqual(results.length, 2);
    assert.ok(results.includes("1"));
    assert.ok(results.includes("2"));
  });

  test("extractLabels estrae le label", async () => {
    const source = (async function* () {
      yield* vertices;
    })();
    const results: string[] = [];
    for await (const label of extraction.extractLabels(source)) {
      results.push(label as string);
    }
    assert.strictEqual(results.length, 2);
    assert.ok(results.every((l) => l === "person"));
  });

  test("extractProperties estrae l'oggetto proprietà", async () => {
    const source = (async function* () {
      yield* vertices;
    })();
    const results: Record<string, unknown>[] = [];
    for await (const props of extraction.extractProperties(source)) {
      results.push(props as Record<string, unknown>);
    }
    assert.strictEqual(results.length, 2);
    assert.deepStrictEqual(results[0], { name: "John", age: 30 });
  });
});
