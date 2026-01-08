# Graphio Monorepo

A lightweight graph database engine in TypeScript with Gremlin-like query support.

## Project Structure

This monorepo consists of the following packages:

- **[`@graphio/core`](./packages/core)**: The query engine, interfaces, and core logic.
- **[`@graphio/storage-memory`](./packages/storage-memory)**: In-memory storage implementation.
- **[`@graphio/storage-file`](./packages/storage-file)**: JSONL file storage implementation.
- **[`@graphio/storage-sqlite`](./packages/storage-sqlite)**: SQLite storage implementation using native `node:sqlite`.
- **[`@graphio/storage-mongodb`](./packages/storage-mongodb)**: MongoDB storage implementation.

## Installation

```bash
npm install @graphio/core @graphio/storage-memory
```

## Usage Example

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

## Development

### Build

To compile all packages:

```bash
npm run build
```

### Test

To run tests:

```bash
npm test
```

## License

MIT
