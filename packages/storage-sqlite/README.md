# @graphio/storage-sqlite

SQLite storage implementation for Graphio using the native `node:sqlite` module.

## Usage

```typescript
import { SQLiteStorage } from "@graphio/storage-sqlite";
const storage = new SQLiteStorage("./database.db");
await storage.init();
```
