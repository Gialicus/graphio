import { test, describe, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { Graphio } from "../src/graph/graph.ts";
import { InMemoryStorage } from "../src/graph/memory.ts";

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

  test("V() recupera tutti i vertici", async () => {
    const results = await graph.gremlin().V().toArray();
    assert.strictEqual(results.length, 4);
  });

  test("V(id) recupera un vertice specifico", async () => {
    const results = await graph.gremlin().V("1").toArray();
    assert.strictEqual(results.length, 1);
    assert.strictEqual((results[0] as any).id, "1");
  });

  test("has() filtra per proprietà", async () => {
    const results = await graph.gremlin().V().has("name", "John").toArray();
    assert.strictEqual(results.length, 1);
    assert.strictEqual((results[0] as any).properties.name, "John");
  });

  test("hasLabel() filtra per label", async () => {
    const results = await graph.gremlin().V().hasLabel("company").toArray();
    assert.strictEqual(results.length, 1);
    assert.strictEqual((results[0] as any).label, "company");
  });

  test("out() attraversa gli archi uscenti", async () => {
    const results = await graph.gremlin().V("1").out("friend").toArray();
    assert.strictEqual(results.length, 1);
    assert.strictEqual((results[0] as any).id, "2");
  });

  test("in() attraversa gli archi entranti", async () => {
    const results = await graph.gremlin().V("2").in("friend").toArray();
    assert.strictEqual(results.length, 1);
    assert.strictEqual((results[0] as any).id, "1");
  });

  test("traversal multi-step (amici di amici)", async () => {
    const results = await graph
      .gremlin()
      .V("1")
      .out("friend")
      .out("friend")
      .toArray();
    assert.strictEqual(results.length, 1);
    assert.strictEqual((results[0] as any).id, "3");
  });

  test("values() proietta i valori delle proprietà", async () => {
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

  test("id() proietta gli ID", async () => {
    const results = await graph.gremlin().V().id().toArray();
    assert.strictEqual(results.length, 4);
    assert.ok(results.includes("1"));
  });

  test("limit() e skip() funzionano correttamente", async () => {
    const results = await graph
      .gremlin()
      .V()
      .values("name")
      .skip(1)
      .limit(1)
      .toArray();
    assert.strictEqual(results.length, 1);
  });

  test("count() restituisce il numero di risultati", async () => {
    const count = await graph.gremlin().V().hasLabel("person").count();
    assert.strictEqual(count, 3);
  });

  test("dedup() rimuove i duplicati", async () => {
    // John (1) -> ACME (4)
    // Jane (2) -> ACME (4) (se Jane lavorasse anche lei in ACME)
    await graph.addEdge({ from: "2", to: "4", label: "worksAt" });

    // Tutti quelli che lavorano in una azienda dove lavora un amico di John
    // John --friend--> Jane --worksAt--> ACME
    // John --worksAt--> ACME
    // Query: V("1").both("friend", "worksAt").out("worksAt")
    // Può produrre ACME più volte

    const resultsWithDup = await graph.gremlin().V().out("worksAt").toArray();
    // Nota: in base al setup base, solo John lavora in ACME.
    // Aggiungiamo un altro percorso per forzare il duplicato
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
      `Dovrebbero esserci duplicati, trovati: ${countWithDup}`
    );
    assert.strictEqual(countWithDedup, 1, "Dedup dovrebbe ridurre a 1");
  });

  test("withPath() traccia correttamente il percorso", async () => {
    // John (1) -> Jane (2) -> Bob (3)
    const results = (await graph
      .gremlin()
      .V("1")
      .out("friend")
      .out("friend")
      .withPath()
      .toArray()) as any[];

    assert.strictEqual(results.length, 1);
    assert.strictEqual(results[0].id, "3");
    assert.strictEqual(results[0].path, "1/2/3");
  });
});
