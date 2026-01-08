import { type GraphioStorage } from "./storage";
import { GremlinQuery } from "./gremlin";
import { type Vertex, type Edge } from "./types";

/**
 * Main entry point for interacting with the graph database.
 */
export class Graphio {
  private storage: GraphioStorage;

  /**
   * Creates a new Graphio instance.
   * @param storage The storage implementation to use.
   */
  constructor(storage: GraphioStorage) {
    this.storage = storage;
  }

  /**
   * Adds a new vertex to the graph.
   * @param vertex The vertex object to add.
   * @throws {Error} If a vertex with the same ID already exists.
   * @returns {Promise<void>}
   */
  async addVertex(vertex: Vertex) {
    if (await this.storage.getVertex(vertex.id)) {
      throw new Error(`Vertex ${vertex.id} already exists`);
    }
    await this.storage.addVertex(vertex);
  }

  /**
   * Adds a new edge to the graph.
   * @param edge The edge object to add.
   * @throws {Error} If an edge between the same source and destination already exists.
   * @returns {Promise<void>}
   */
  async addEdge(edge: Edge) {
    if (await this.storage.getEdge(edge.from, edge.to)) {
      throw new Error(`Edge ${edge.from} -> ${edge.to} already exists`);
    }
    await this.storage.addEdge(edge);
  }

  /**
   * Starts a new Gremlin query.
   * @returns {GremlinQuery<any>} A new Gremlin query instance.
   */
  gremlin(): GremlinQuery<any> {
    return new GremlinQuery<any>(this.storage);
  }
}
