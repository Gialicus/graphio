import { Graphio } from "@graphio/core";
import { SQLiteStorage } from "@graphio/storage-sqlite";
import { rm } from "node:fs/promises";

async function test() {
  console.log("--- Starting Smoke Test on build files ---");

  const DB_FILE = "./smoke-test.db";
  const storage = new SQLiteStorage(DB_FILE);

  try {
    await storage.init();
    const graph = new Graphio(storage);

    await graph.addVertex({ id: "1", label: "test", properties: { ok: true } });
    const results = await graph.gremlin().V("1").toArray();

    console.log("Query result:", results);

    if (results.length === 1 && results[0].id === "1") {
      console.log("✅ TEST PASSED: The build library works correctly!");
    } else {
      console.error("❌ TEST FAILED: Unexpected results.");
      process.exit(1);
    }
  } catch (error) {
    console.error("❌ TEST ERROR:", error.message);
    process.exit(1);
  } finally {
    try {
      await storage.close();
    } catch (e) {
      // Ignore close errors
    }
    await rm(DB_FILE, { force: true });
  }
}

test().catch(console.error);
