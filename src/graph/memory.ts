import { type Edge, type Vertex } from "./graph.ts";
import { type GraphioStorage } from "./storage.ts";

export class InMemoryStorage implements GraphioStorage {
  private vertices: Map<string, Vertex> = new Map();
  private edges: Map<string, Edge> = new Map();
  // Indici per velocizzare le query
  private outEdges: Map<string, Edge[]> = new Map();
  private inEdges: Map<string, Edge[]> = new Map();

  async addVertex(vertex: Vertex): Promise<void> {
    this.vertices.set(vertex.id, vertex);
  }
  async getVertex(id: string): Promise<Vertex | undefined> {
    return this.vertices.get(id);
  }
  async addEdge(edge: Edge): Promise<void> {
    const key = edge.from + edge.to + edge.label;
    if (this.edges.has(key)) return;

    this.edges.set(key, edge);

    // Aggiorna indici
    if (!this.outEdges.has(edge.from)) this.outEdges.set(edge.from, []);
    this.outEdges.get(edge.from)!.push(edge);

    if (!this.inEdges.has(edge.to)) this.inEdges.set(edge.to, []);
    this.inEdges.get(edge.to)!.push(edge);
  }
  async getEdge(from: string, to: string): Promise<Edge | undefined> {
    // Nota: questo metodo ora è meno preciso se ci sono più archi tra gli stessi nodi
    // Ma manteniamo la compatibilità con l'interfaccia esistente
    return Array.from(this.edges.values()).find(
      (e) => e.from === from && e.to === to
    );
  }

  async *getVertices(filter?: (v: Vertex) => boolean): AsyncIterable<Vertex> {
    for (const vertex of this.vertices.values()) {
      if (!filter || filter(vertex)) {
        yield vertex;
      }
    }
  }

  async *getEdgesByFrom(from: string, label?: string): AsyncIterable<Edge> {
    const edges = this.outEdges.get(from) || [];
    for (const edge of edges) {
      if (!label || edge.label === label) {
        yield edge;
      }
    }
  }

  async *getEdgesByTo(to: string, label?: string): AsyncIterable<Edge> {
    const edges = this.inEdges.get(to) || [];
    for (const edge of edges) {
      if (!label || edge.label === label) {
        yield edge;
      }
    }
  }

  async *getEdges(filter?: (e: Edge) => boolean): AsyncIterable<Edge> {
    for (const edge of this.edges.values()) {
      if (!filter || filter(edge)) {
        yield edge;
      }
    }
  }

  async *getVertexIds(filter?: (v: Vertex) => boolean): AsyncIterable<string> {
    for (const vertex of this.vertices.values()) {
      if (!filter || filter(vertex)) {
        yield vertex.id;
      }
    }
  }
}
