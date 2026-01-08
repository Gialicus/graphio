# Graphio Monorepo

Un motore di database a grafo leggero in TypeScript con supporto per query simili a Gremlin.

## Struttura del Progetto

Il monorepo è composto dai seguenti pacchetti:

- **[`@graphio/core`](./packages/core)**: Il motore di query, le interfacce e la logica core.
- **[`@graphio/storage-memory`](./packages/storage-memory)**: Implementazione di storage in-memory.
- **[`@graphio/storage-file`](./packages/storage-file)**: Implementazione di storage su file JSONL.

## Installazione

```bash
npm install @graphio/core @graphio/storage-memory
```

## Esempio d'uso

```typescript
import { Graphio } from "@graphio/core";
import { InMemoryStorage } from "@graphio/storage-memory";

const storage = new InMemoryStorage();
const graph = new Graphio(storage);

await graph.addVertex({
  id: "1",
  label: "person",
  properties: { name: "John" },
});
await graph.addVertex({
  id: "2",
  label: "person",
  properties: { name: "Jane" },
});
await graph.addEdge({ from: "1", to: "2", label: "friend" });

const friends = await graph.gremlin().V("1").out("friend").toArray();
console.log(friends);
```

## Sviluppo

### Build

Per compilare tutti i pacchetti:

```bash
npm run build
```

### Test

Per eseguire i test:

```bash
npm test
```

## Licenza

MIT
