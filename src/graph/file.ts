import * as fs from "node:fs/promises";
import * as path from "node:path";
import * as readline from "node:readline";
import { createReadStream, createWriteStream, type WriteStream } from "node:fs";
import { type Edge, type Vertex } from "./graph.ts";
import { type GraphioStorage } from "./storage.ts";

export class FileStorage implements GraphioStorage {
  private baseDir: string;
  private verticesPath: string;
  private edgesPath: string;

  constructor(baseDir: string) {
    this.baseDir = baseDir;
    this.verticesPath = path.join(baseDir, "vertices.jsonl");
    this.edgesPath = path.join(baseDir, "edges.jsonl");
  }

  async init(): Promise<void> {
    await fs.mkdir(this.baseDir, { recursive: true });
    // Assicuriamoci che i file esistano per evitare errori di lettura
    await this.ensureFile(this.verticesPath);
    await this.ensureFile(this.edgesPath);
  }

  private async ensureFile(filePath: string): Promise<void> {
    try {
      await fs.access(filePath);
    } catch {
      await fs.writeFile(filePath, "");
    }
  }

  async addVertex(vertex: Vertex): Promise<void> {
    await fs.appendFile(this.verticesPath, JSON.stringify(vertex) + "\n");
  }

  async getVertex(id: string): Promise<Vertex | undefined> {
    for await (const vertex of this.getVertices()) {
      if (vertex.id === id) return vertex;
    }
    return undefined;
  }

  async addEdge(edge: Edge): Promise<void> {
    await fs.appendFile(this.edgesPath, JSON.stringify(edge) + "\n");
  }

  async getEdge(from: string, to: string): Promise<Edge | undefined> {
    for await (const edge of this.getEdges()) {
      if (edge.from === from && edge.to === to) return edge;
    }
    return undefined;
  }

  async *getVertices(filter?: (v: Vertex) => boolean): AsyncIterable<Vertex> {
    const fileStream = createReadStream(this.verticesPath);
    const rl = readline.createInterface({
      input: fileStream,
      crlfDelay: Infinity,
    });

    for await (const line of rl) {
      if (!line.trim()) continue;
      const vertex = JSON.parse(line) as Vertex;
      if (!filter || filter(vertex)) {
        yield vertex;
      }
    }
  }

  async *getEdgesByFrom(from: string, label?: string): AsyncIterable<Edge> {
    for await (const edge of this.getEdges()) {
      if (edge.from === from && (!label || edge.label === label)) {
        yield edge;
      }
    }
  }

  async *getEdgesByTo(to: string, label?: string): AsyncIterable<Edge> {
    for await (const edge of this.getEdges()) {
      if (edge.to === to && (!label || edge.label === label)) {
        yield edge;
      }
    }
  }

  async *getEdges(filter?: (e: Edge) => boolean): AsyncIterable<Edge> {
    const fileStream = createReadStream(this.edgesPath);
    const rl = readline.createInterface({
      input: fileStream,
      crlfDelay: Infinity,
    });

    for await (const line of rl) {
      if (!line.trim()) continue;
      const edge = JSON.parse(line) as Edge;
      if (!filter || filter(edge)) {
        yield edge;
      }
    }
  }

  async *getVertexIds(filter?: (v: Vertex) => boolean): AsyncIterable<string> {
    for await (const vertex of this.getVertices(filter)) {
      yield vertex.id;
    }
  }
}
