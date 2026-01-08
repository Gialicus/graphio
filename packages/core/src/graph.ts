import { type GraphioStorage } from "./storage.ts";
import { GremlinQuery } from "./gremlin.ts";
import { type Vertex, type Edge } from "./types.ts";

export class Graphio {
  private storage: GraphioStorage;
  constructor(storage: GraphioStorage) {
    this.storage = storage;
  }

  async addVertex(vertex: Vertex) {
    if (await this.storage.getVertex(vertex.id)) {
      throw new Error(`Vertex ${vertex.id} already exists`);
    }
    await this.storage.addVertex(vertex);
  }

  async addEdge(edge: Edge) {
    if (await this.storage.getEdge(edge.from, edge.to)) {
      throw new Error(`Edge ${edge.from} -> ${edge.to} already exists`);
    }
    await this.storage.addEdge(edge);
  }

  async getVertex(id: string) {
    return await this.storage.getVertex(id);
  }

  async getEdge(from: string, to: string) {
    return await this.storage.getEdge(from, to);
  }

  gremlin(): GremlinQuery<any> {
    return new GremlinQuery<any>(this.storage);
  }
}
