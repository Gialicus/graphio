import { DatabaseSync } from "node:sqlite";
import { type Edge, type Vertex, type GraphioStorage } from "@graphio/core";

/**
 * SQLite implementation of GraphioStorage using node:sqlite.
 */
export class SQLiteStorage implements GraphioStorage {
  private db: DatabaseSync | null;

  /**
   * Creates a new SQLiteStorage instance.
   * @param filename Path to the SQLite database file.
   */
  constructor(filename: string) {
    this.db = new DatabaseSync(filename);
  }

  /**
   * Initializes the database by creating necessary tables and indexes.
   */
  async init(): Promise<void> {
    if (!this.db) throw new Error("Database is not open");
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS vertices (
        id TEXT PRIMARY KEY,
        label TEXT NOT NULL,
        properties TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS edges (
        from_id TEXT NOT NULL,
        to_id TEXT NOT NULL,
        label TEXT NOT NULL,
        PRIMARY KEY (from_id, to_id, label),
        FOREIGN KEY (from_id) REFERENCES vertices(id),
        FOREIGN KEY (to_id) REFERENCES vertices(id)
      );
      CREATE INDEX IF NOT EXISTS idx_edges_from ON edges(from_id);
      CREATE INDEX IF NOT EXISTS idx_edges_to ON edges(to_id);
    `);
  }

  /** @inheritdoc */
  async addVertex(vertex: Vertex): Promise<void> {
    if (!this.db) throw new Error("Database is not open");
    const stmt = this.db.prepare(
      "INSERT INTO vertices (id, label, properties) VALUES (?, ?, ?)"
    );
    stmt.run(vertex.id, vertex.label, JSON.stringify(vertex.properties));
  }

  /** @inheritdoc */
  async getVertex(id: string): Promise<Vertex | undefined> {
    if (!this.db) throw new Error("Database is not open");
    const stmt = this.db.prepare("SELECT * FROM vertices WHERE id = ?");
    const row = stmt.get(id) as any;
    if (!row) return undefined;

    return {
      id: row.id,
      label: row.label,
      properties: JSON.parse(row.properties),
    };
  }

  /** @inheritdoc */
  async addEdge(edge: Edge): Promise<void> {
    if (!this.db) throw new Error("Database is not open");
    const stmt = this.db.prepare(
      "INSERT OR IGNORE INTO edges (from_id, to_id, label) VALUES (?, ?, ?)"
    );
    stmt.run(edge.from, edge.to, edge.label);
  }

  /** @inheritdoc */
  async getEdge(from: string, to: string): Promise<Edge | undefined> {
    if (!this.db) throw new Error("Database is not open");
    const stmt = this.db.prepare(
      "SELECT * FROM edges WHERE from_id = ? AND to_id = ?"
    );
    const row = stmt.get(from, to) as any;
    if (!row) return undefined;

    return {
      from: row.from_id,
      to: row.to_id,
      label: row.label,
    };
  }

  /** @inheritdoc */
  async *getVertices(filter?: (v: Vertex) => boolean): AsyncIterable<Vertex> {
    if (!this.db) throw new Error("Database is not open");
    const stmt = this.db.prepare("SELECT * FROM vertices");
    for (const row of stmt.all() as any[]) {
      const vertex: Vertex = {
        id: row.id,
        label: row.label,
        properties: JSON.parse(row.properties),
      };
      if (!filter || filter(vertex)) {
        yield vertex;
      }
    }
  }

  /** @inheritdoc */
  async *getEdgesByFrom(from: string, label?: string): AsyncIterable<Edge> {
    if (!this.db) throw new Error("Database is not open");
    let sql = "SELECT * FROM edges WHERE from_id = ?";
    const params: any[] = [from];

    if (label) {
      sql += " AND label = ?";
      params.push(label);
    }

    const stmt = this.db.prepare(sql);
    for (const row of stmt.all(...params) as any[]) {
      yield {
        from: row.from_id,
        to: row.to_id,
        label: row.label,
      };
    }
  }

  /** @inheritdoc */
  async *getEdgesByTo(to: string, label?: string): AsyncIterable<Edge> {
    if (!this.db) throw new Error("Database is not open");
    let sql = "SELECT * FROM edges WHERE to_id = ?";
    const params: any[] = [to];

    if (label) {
      sql += " AND label = ?";
      params.push(label);
    }

    const stmt = this.db.prepare(sql);
    for (const row of stmt.all(...params) as any[]) {
      yield {
        from: row.from_id,
        to: row.to_id,
        label: row.label,
      };
    }
  }

  /** @inheritdoc */
  async *getEdges(filter?: (e: Edge) => boolean): AsyncIterable<Edge> {
    if (!this.db) throw new Error("Database is not open");
    const stmt = this.db.prepare("SELECT * FROM edges");
    for (const row of stmt.all() as any[]) {
      const edge: Edge = {
        from: row.from_id,
        to: row.to_id,
        label: row.label,
      };
      if (!filter || filter(edge)) {
        yield edge;
      }
    }
  }

  /** @inheritdoc */
  async *getVertexIds(filter?: (v: Vertex) => boolean): AsyncIterable<string> {
    for await (const vertex of this.getVertices(filter)) {
      yield vertex.id;
    }
  }

  /**
   * Closes the database connection.
   */
  async close(): Promise<void> {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}
