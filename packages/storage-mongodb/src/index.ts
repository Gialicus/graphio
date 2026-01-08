import { MongoClient, type Db, type Collection } from "mongodb";
import { type Edge, type Vertex, type GraphioStorage } from "@graphio/core";

/**
 * MongoDB implementation of GraphioStorage.
 */
export class MongoDBStorage implements GraphioStorage {
  private client: MongoClient;
  private dbName: string;
  private db: Db | null = null;
  private verticesCol: Collection<any> | null = null;
  private edgesCol: Collection<any> | null = null;

  /**
   * Creates a new MongoDBStorage instance.
   * @param uri MongoDB connection URI.
   * @param dbName Name of the database to use.
   */
  constructor(uri: string, dbName: string) {
    this.client = new MongoClient(uri);
    this.dbName = dbName;
  }

  /**
   * Initializes the database connection and creates collections/indexes.
   */
  async init(): Promise<void> {
    await this.client.connect();
    this.db = this.client.db(this.dbName);
    this.verticesCol = this.db.collection("vertices");
    this.edgesCol = this.db.collection("edges");

    // Create indexes
    await this.verticesCol.createIndex({ id: 1 }, { unique: true });
    await this.edgesCol.createIndex({ from: 1, to: 1, label: 1 }, { unique: true });
    await this.edgesCol.createIndex({ from: 1, label: 1 });
    await this.edgesCol.createIndex({ to: 1, label: 1 });
  }

  private getCols() {
    if (!this.verticesCol || !this.edgesCol) {
      throw new Error("Storage not initialized. Call init() first.");
    }
    return { vertices: this.verticesCol, edges: this.edgesCol };
  }

  /** @inheritdoc */
  async addVertex(vertex: Vertex): Promise<void> {
    const { vertices } = this.getCols();
    // Use vertex.id as the document's id for easier lookups
    await vertices.updateOne(
      { id: vertex.id },
      { $set: vertex },
      { upsert: true }
    );
  }

  /** @inheritdoc */
  async getVertex(id: string): Promise<Vertex | undefined> {
    const { vertices } = this.getCols();
    const doc = await vertices.findOne({ id });
    if (!doc) return undefined;

    // Remove MongoDB internal _id for compatibility
    const { _id, ...vertex } = doc;
    return vertex as Vertex;
  }

  /** @inheritdoc */
  async addEdge(edge: Edge): Promise<void> {
    const { edges } = this.getCols();
    await edges.updateOne(
      { from: edge.from, to: edge.to, label: edge.label },
      { $set: edge },
      { upsert: true }
    );
  }

  /** @inheritdoc */
  async getEdge(from: string, to: string): Promise<Edge | undefined> {
    const { edges } = this.getCols();
    const doc = await edges.findOne({ from, to });
    if (!doc) return undefined;

    const { _id, ...edge } = doc;
    return edge as Edge;
  }

  /** @inheritdoc */
  async *getVertices(filter?: (v: Vertex) => boolean): AsyncIterable<Vertex> {
    const { vertices } = this.getCols();
    const cursor = vertices.find({});

    for await (const doc of cursor) {
      const { _id, ...vertex } = doc;
      if (!filter || filter(vertex as Vertex)) {
        yield vertex as Vertex;
      }
    }
  }

  /** @inheritdoc */
  async *getEdgesByFrom(from: string, label?: string): AsyncIterable<Edge> {
    const { edges } = this.getCols();
    const query: any = { from };
    if (label) query.label = label;

    const cursor = edges.find(query);
    for await (const doc of cursor) {
      const { _id, ...edge } = doc;
      yield edge as Edge;
    }
  }

  /** @inheritdoc */
  async *getEdgesByTo(to: string, label?: string): AsyncIterable<Edge> {
    const { edges } = this.getCols();
    const query: any = { to };
    if (label) query.label = label;

    const cursor = edges.find(query);
    for await (const doc of cursor) {
      const { _id, ...edge } = doc;
      yield edge as Edge;
    }
  }

  /** @inheritdoc */
  async *getEdges(filter?: (e: Edge) => boolean): AsyncIterable<Edge> {
    const { edges } = this.getCols();
    const cursor = edges.find({});

    for await (const doc of cursor) {
      const { _id, ...edge } = doc;
      if (!filter || filter(edge as Edge)) {
        yield edge as Edge;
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
   * Closes the MongoDB connection.
   */
  async close(): Promise<void> {
    await this.client.close();
  }
}
