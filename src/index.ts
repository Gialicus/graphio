import { Graphio } from "./graph/graph.ts";
import { FileStorage } from "./graph/file.ts";
import * as fs from "node:fs/promises";
import { constants } from "node:buffer";

const storage = new FileStorage("./data");
await storage.init();
const graph = new Graphio(storage);

// Vertici
await graph.addVertex({
  id: "1",
  label: "person",
  properties: { name: "John", age: 30, city: "Rome" },
});
await graph.addVertex({
  id: "2",
  label: "person",
  properties: { name: "Jane", age: 25, city: "Milan" },
});
await graph.addVertex({
  id: "3",
  label: "person",
  properties: { name: "Bob", age: 40, city: "Rome" },
});
await graph.addVertex({
  id: "4",
  label: "company",
  properties: { name: "ACME", industry: "tech" },
});
await graph.addVertex({
  id: "5",
  label: "company",
  properties: { name: "Globex", industry: "finance" },
});
await graph.addVertex({
  id: "6",
  label: "project",
  properties: { name: "Apollo", budget: 50000 },
});
await graph.addVertex({
  id: "7",
  label: "project",
  properties: { name: "Gemini", budget: 20000 },
});
await graph.addVertex({
  id: "8",
  label: "person",
  properties: { name: "Alice", age: 35, city: "Milan" },
});

// Archi
await graph.addEdge({ from: "1", to: "2", label: "friend" });
await graph.addEdge({ from: "2", to: "3", label: "friend" });
await graph.addEdge({ from: "1", to: "4", label: "worksAt" });
await graph.addEdge({ from: "2", to: "4", label: "worksAt" });
await graph.addEdge({ from: "3", to: "5", label: "worksAt" });
await graph.addEdge({ from: "4", to: "6", label: "sponsors" });
await graph.addEdge({ from: "5", to: "7", label: "sponsors" });
await graph.addEdge({ from: "3", to: "6", label: "worksOn" });
await graph.addEdge({ from: "2", to: "6", label: "worksOn" });
await graph.addEdge({ from: "1", to: "7", label: "worksOn" });
await graph.addEdge({ from: "8", to: "5", label: "worksAt" });
await graph.addEdge({ from: "8", to: "3", label: "friend" });
await graph.addEdge({ from: "8", to: "2", label: "friend" });

// Test API Gremlin
const g = graph.gremlin();

const results = await g.V().out("friend").out("friend").withPath().toArray();
console.log(results);

await fs.rm("./data", { recursive: true, force: true });
