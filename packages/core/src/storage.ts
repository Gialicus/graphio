import { type Edge, type Vertex } from "./types";

/**
 * Interface for graph storage implementations.
 */
export interface GraphioStorage {
  /**
   * Persists a new vertex.
   */
  addVertex(vertex: Vertex): Promise<void>;

  /**
   * Retrieves a vertex by its ID.
   */
  getVertex(id: string): Promise<Vertex | undefined>;

  /**
   * Persists a new edge.
   */
  addEdge(edge: Edge): Promise<void>;

  /**
   * Retrieves an edge between two vertices.
   */
  getEdge(from: string, to: string): Promise<Edge | undefined>;

  /**
   * Returns an async iterable of all vertices, optionally filtered.
   */
  getVertices(filter?: (v: Vertex) => boolean): AsyncIterable<Vertex>;

  /**
   * Returns an async iterable of edges starting from a specific vertex.
   */
  getEdgesByFrom(from: string, label?: string): AsyncIterable<Edge>;

  /**
   * Returns an async iterable of edges ending at a specific vertex.
   */
  getEdgesByTo(to: string, label?: string): AsyncIterable<Edge>;

  /**
   * Returns an async iterable of all edges, optionally filtered.
   */
  getEdges(filter?: (e: Edge) => boolean): AsyncIterable<Edge>;

  /**
   * Returns an async iterable of all vertex IDs, optionally filtered.
   */
  getVertexIds(filter?: (v: Vertex) => boolean): AsyncIterable<string>;
}
