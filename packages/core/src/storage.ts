import { type Edge, type Vertex } from "./types.ts";

export interface GraphioStorage {
  addVertex(vertex: Vertex): Promise<void>;
  getVertex(id: string): Promise<Vertex | undefined>;
  addEdge(edge: Edge): Promise<void>;
  getEdge(from: string, to: string): Promise<Edge | undefined>;
  // Lazy query methods
  getVertices(filter?: (v: Vertex) => boolean): AsyncIterable<Vertex>;
  getEdgesByFrom(from: string, label?: string): AsyncIterable<Edge>;
  getEdgesByTo(to: string, label?: string): AsyncIterable<Edge>;
  getEdges(filter?: (e: Edge) => boolean): AsyncIterable<Edge>;
  getVertexIds(filter?: (v: Vertex) => boolean): AsyncIterable<string>;
}
