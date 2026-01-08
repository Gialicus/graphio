import { type Edge, type Vertex, type GraphioStorage } from "@graphio/core";

/**
 * In-memory implementation of GraphioStorage.
 */
export class InMemoryStorage implements GraphioStorage {
  private vertices: Map<string, Vertex> = new Map();
  private edges: Map<string, Edge> = new Map();
  // Indexes to speed up queries
  private outEdges: Map<string, Edge[]> = new Map();
  private inEdges: Map<string, Edge[]> = new Map();

  /** @inheritdoc */
  async addVertex(vertex: Vertex): Promise<void> {
    this.vertices.set(vertex.id, vertex);
  }

  /** @inheritdoc */
  async getVertex(id: string): Promise<Vertex | undefined> {
    return this.vertices.get(id);
  }

  /** @inheritdoc */
  async addEdge(edge: Edge): Promise<void> {
    const key = edge.from + edge.to + edge.label;
    if (this.edges.has(key)) return;

    this.edges.set(key, edge);

    // Update indexes
    if (!this.outEdges.has(edge.from)) this.outEdges.set(edge.from, []);
    this.outEdges.get(edge.from)!.push(edge);

    if (!this.inEdges.has(edge.to)) this.inEdges.set(edge.to, []);
    this.inEdges.get(edge.to)!.push(edge);
  }

  /** @inheritdoc */
  async getEdge(from: string, to: string): Promise<Edge | undefined> {
    // Note: this method is less precise if there are multiple edges between the same nodes
    // but we maintain compatibility with the existing interface.
    return Array.from(this.edges.values()).find(
      (e) => e.from === from && e.to === to
    );
  }

  /** @inheritdoc */
  async *getVertices(filter?: (v: Vertex) => boolean): AsyncIterable<Vertex> {
    for (const vertex of this.vertices.values()) {
      if (!filter || filter(vertex)) {
        yield vertex;
      }
    }
  }

  /** @inheritdoc */
  async *getEdgesByFrom(from: string, label?: string): AsyncIterable<Edge> {
    const edges = this.outEdges.get(from) || [];
    for (const edge of edges) {
      if (!label || edge.label === label) {
        yield edge;
      }
    }
  }

  /** @inheritdoc */
  async *getEdgesByTo(to: string, label?: string): AsyncIterable<Edge> {
    const edges = this.inEdges.get(to) || [];
    for (const edge of edges) {
      if (!label || edge.label === label) {
        yield edge;
      }
    }
  }

  /** @inheritdoc */
  async *getEdges(filter?: (e: Edge) => boolean): AsyncIterable<Edge> {
    for (const edge of this.edges.values()) {
      if (!filter || filter(edge)) {
        yield edge;
      }
    }
  }

  /** @inheritdoc */
  async *getVertexIds(filter?: (v: Vertex) => boolean): AsyncIterable<string> {
    for (const vertex of this.vertices.values()) {
      if (!filter || filter(vertex)) {
        yield vertex.id;
      }
    }
  }
}
