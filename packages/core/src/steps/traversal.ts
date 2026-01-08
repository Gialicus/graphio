import { type GraphioStorage } from "../storage";
import {
  type Edge,
  type Vertex,
  type QueryElement,
  isVertex,
  isEdge,
} from "../types";

export async function* traverseOut(
  storage: GraphioStorage,
  source: AsyncIterable<QueryElement>,
  label?: string,
  pathEnabled = false
): AsyncIterableIterator<Vertex> {
  for await (const item of source) {
    if (!isVertex(item)) continue;

    for await (const edge of storage.getEdgesByFrom(item.id, label)) {
      const vertex = await storage.getVertex(edge.to);
      if (!vertex) continue;

      if (pathEnabled) {
        yield { ...vertex, path: `${item.path}/${vertex.id}` };
        continue;
      }
      yield vertex;
    }
  }
}

export async function* traverseIn(
  storage: GraphioStorage,
  source: AsyncIterable<QueryElement>,
  label?: string,
  pathEnabled = false
): AsyncIterableIterator<Vertex> {
  for await (const item of source) {
    if (!isVertex(item)) continue;

    for await (const edge of storage.getEdgesByTo(item.id, label)) {
      const vertex = await storage.getVertex(edge.from);
      if (!vertex) continue;

      if (pathEnabled) {
        yield { ...vertex, path: `${item.path}/${vertex.id}` };
        continue;
      }
      yield vertex;
    }
  }
}

export async function* traverseBoth(
  storage: GraphioStorage,
  source: AsyncIterable<QueryElement>,
  label?: string,
  pathEnabled = false
): AsyncIterableIterator<Vertex> {
  for await (const item of source) {
    if (!isVertex(item)) continue;

    // Outbound
    for await (const edge of storage.getEdgesByFrom(item.id, label)) {
      const vertex = await storage.getVertex(edge.to);
      if (vertex) {
        yield pathEnabled
          ? { ...vertex, path: `${item.path}/${vertex.id}` }
          : vertex;
      }
    }

    // Inbound
    for await (const edge of storage.getEdgesByTo(item.id, label)) {
      const vertex = await storage.getVertex(edge.from);
      if (vertex) {
        yield pathEnabled
          ? { ...vertex, path: `${item.path}/${vertex.id}` }
          : vertex;
      }
    }
  }
}

export async function* getOutEdges(
  storage: GraphioStorage,
  source: AsyncIterable<QueryElement>,
  label?: string
): AsyncIterableIterator<Edge> {
  for await (const item of source) {
    if (!isVertex(item)) continue;
    yield* storage.getEdgesByFrom(item.id, label);
  }
}

export async function* getInEdges(
  storage: GraphioStorage,
  source: AsyncIterable<QueryElement>,
  label?: string
): AsyncIterableIterator<Edge> {
  for await (const item of source) {
    if (!isVertex(item)) continue;
    yield* storage.getEdgesByTo(item.id, label);
  }
}

export async function* getBothEdges(
  storage: GraphioStorage,
  source: AsyncIterable<QueryElement>,
  label?: string
): AsyncIterableIterator<Edge> {
  for await (const item of source) {
    if (!isVertex(item)) continue;
    yield* storage.getEdgesByFrom(item.id, label);
    yield* storage.getEdgesByTo(item.id, label);
  }
}

export async function* getInVertices(
  storage: GraphioStorage,
  source: AsyncIterable<QueryElement>,
  pathEnabled = false
): AsyncIterableIterator<Vertex> {
  for await (const item of source) {
    if (!isEdge(item)) continue;
    const vertex = await storage.getVertex(item.to);
    if (vertex) {
      yield pathEnabled ? { ...vertex, path: vertex.id } : vertex;
    }
  }
}

export async function* getOutVertices(
  storage: GraphioStorage,
  source: AsyncIterable<QueryElement>,
  pathEnabled = false
): AsyncIterableIterator<Vertex> {
  for await (const item of source) {
    if (!isEdge(item)) continue;
    const vertex = await storage.getVertex(item.from);
    if (vertex) {
      yield pathEnabled ? { ...vertex, path: vertex.id } : vertex;
    }
  }
}

export async function* getOtherVertices(
  storage: GraphioStorage,
  source: AsyncIterable<QueryElement>,
  isFromInE: boolean,
  pathEnabled = false
): AsyncIterableIterator<Vertex> {
  for await (const item of source) {
    if (isEdge(item)) {
      const vertexId = isFromInE ? item.to : item.from;
      const vertex = await storage.getVertex(vertexId);
      if (vertex) {
        yield pathEnabled ? { ...vertex, path: vertex.id } : vertex;
      }
      continue;
    }

    if (!isVertex(item)) continue;

    for await (const edge of storage.getEdgesByFrom(item.id)) {
      const otherVertex = await storage.getVertex(edge.to);
      if (otherVertex) {
        yield pathEnabled
          ? { ...otherVertex, path: `${item.path}/${otherVertex.id}` }
          : otherVertex;
      }
    }
    for await (const edge of storage.getEdgesByTo(item.id)) {
      const otherVertex = await storage.getVertex(edge.from);
      if (otherVertex) {
        yield pathEnabled
          ? { ...otherVertex, path: `${item.path}/${otherVertex.id}` }
          : otherVertex;
      }
    }
  }
}
