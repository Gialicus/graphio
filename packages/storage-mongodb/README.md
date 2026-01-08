# @graphio/storage-mongodb

MongoDB storage implementation for Graphio.

## Usage

```typescript
import { MongoDBStorage } from "@graphio/storage-mongodb";

const storage = new MongoDBStorage("mongodb://localhost:27017", "graphio_db");
await storage.init();
```
