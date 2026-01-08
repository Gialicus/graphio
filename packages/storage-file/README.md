# @graphio/storage-file

JSONL file storage implementation for Graphio.

## Usage

```typescript
import { FileStorage } from "@graphio/storage-file";
const storage = new FileStorage("./db-path");
await storage.init();
```
