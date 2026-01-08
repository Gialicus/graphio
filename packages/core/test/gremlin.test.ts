import { test, describe, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { Graphio } from "../src/index";
import { InMemoryStorage } from "../../storage-memory/src/index";

describe("GremlinQuery", () => {
  let graph: Graphio;

  beforeEach(async () => {
    const storage = new InMemoryStorage();
    graph = new Graphio(storage);

    // Setup test data
    await graph.addVertex({
      id: "1",
      label: "person",
      properties: { name: "John", age: 30 },
    });
    await graph.addVertex({
      id: "2",
      label: "person",
      properties: { name: "Jane", age: 25 },
    });
    await graph.addVertex({
      id: "3",
      label: "person",
      properties: { name: "Bob", age: 40 },
    });
    await graph.addVertex({
      id: "4",
      label: "company",
      properties: { name: "ACME" },
    });

    await graph.addEdge({ from: "1", to: "2", label: "friend" });
    await graph.addEdge({ from: "2", to: "3", label: "friend" });
    await graph.addEdge({ from: "1", to: "4", label: "worksAt" });
  });

  test("V() retrieves all vertices", async () => {
    const results = await graph.gremlin().V().toArray();
    assert.strictEqual(results.length, 4);
  });

  test("V(id) retrieves a specific vertex", async () => {
    const results = await graph.gremlin().V("1").toArray();
    assert.strictEqual(results.length, 1);
    assert.strictEqual((results[0] as any).id, "1");
  });

  test("has() filters by property", async () => {
    const results = await graph.gremlin().V().has("name", "John").toArray();
    assert.strictEqual(results.length, 1);
    assert.strictEqual((results[0] as any).properties.name, "John");
  });

  test("hasLabel() filters by label", async () => {
    const results = await graph.gremlin().V().hasLabel("company").toArray();
    assert.strictEqual(results.length, 1);
    assert.strictEqual((results[0] as any).label, "company");
  });

  test("out() traverses outgoing edges", async () => {
    const results = await graph.gremlin().V("1").out("friend").toArray();
    assert.strictEqual(results.length, 1);
    assert.strictEqual((results[0] as any).id, "2");
  });

  test("in() traverses incoming edges", async () => {
    const results = await graph.gremlin().V("2").in("friend").toArray();
    assert.strictEqual(results.length, 1);
    assert.strictEqual((results[0] as any).id, "1");
  });

  test("multi-step traversal (friends of friends)", async () => {
    const results = await graph
      .gremlin()
      .V("1")
      .out("friend")
      .out("friend")
      .toArray();
    assert.strictEqual(results.length, 1);
    assert.strictEqual((results[0] as any).id, "3");
  });

  test("values() projects property values", async () => {
    const results = await graph
      .gremlin()
      .V()
      .hasLabel("person")
      .values("name")
      .toArray();
    assert.strictEqual(results.length, 3);
    assert.ok(results.includes("John"));
    assert.ok(results.includes("Jane"));
    assert.ok(results.includes("Bob"));
  });

  test("id() projects IDs", async () => {
    const results = await graph.gremlin().V().id().toArray();
    assert.strictEqual(results.length, 4);
    assert.ok(results.includes("1"));
  });

  test("limit() and skip() work correctly", async () => {
    const results = await graph
      .gremlin()
      .V()
      .values("name")
      .skip(1)
      .limit(1)
      .toArray();
    assert.strictEqual(results.length, 1);
  });

  test("count() returns the number of results", async () => {
    const count = await graph.gremlin().V().hasLabel("person").count();
    assert.strictEqual(count, 3);
  });

  test("dedup() removes duplicates", async () => {
    // John (1) -> ACME (4)
    // Jane (2) -> ACME (4) (if Jane also works at ACME)
    await graph.addEdge({ from: "2", to: "4", label: "worksAt" });

    // Everyone who works at a company where a friend of John works
    // John --friend--> Jane --worksAt--> ACME
    // John --worksAt--> ACME
    // Query: V("1").both("friend", "worksAt").out("worksAt")
    // May produce ACME multiple times

    const resultsWithDup = await graph.gremlin().V().out("worksAt").toArray();
    // Note: based on the basic setup, only John works at ACME.
    // We add another path to force a duplicate
    await graph.addEdge({ from: "3", to: "4", label: "worksAt" });

    const countWithDup = await graph.gremlin().V().out("worksAt").count();
    const countWithDedup = await graph
      .gremlin()
      .V()
      .out("worksAt")
      .dedup()
      .count();

    assert.ok(
      countWithDup > 1,
      `Should have duplicates, found: ${countWithDup}`
    );
    assert.strictEqual(countWithDedup, 1, "Dedup should reduce to 1");
  });

  test("withPath() tracks the path correctly", async () => {
    // John (1) -> Jane (2) -> Bob (3)
    const results = await graph
      .gremlin()
      .V("1")
      .out("friend")
      .out("friend")
      .withPath()
      .toArray();

    assert.strictEqual(results.length, 1);
    assert.strictEqual(results[0].id, "3");
    assert.strictEqual(results[0].path, "1/2/3");
  });
});
