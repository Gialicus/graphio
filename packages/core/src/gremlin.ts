import { type GraphioStorage } from "./storage.ts";
import { type Edge, type Vertex } from "./graph.ts";

type QueryElement = Vertex | Edge | string | unknown;

const QueryType = {
  VERTICES: "VERTICES",
  EDGES: "EDGES",
  VALUES: "VALUES",
  LABELS: "LABELS",
  IDS: "IDS",
  PROPERTIES: "PROPERTIES",
} as const;

type QueryType = (typeof QueryType)[keyof typeof QueryType];

type QueryStep =
  | { type: "V"; ids?: string | string[] }
  | { type: "E" }
  | { type: "out"; label?: string }
  | { type: "in"; label?: string }
  | { type: "both"; label?: string }
  | { type: "outE"; label?: string }
  | { type: "inE"; label?: string }
  | { type: "bothE"; label?: string }
  | { type: "inV" }
  | { type: "outV" }
  | { type: "otherV" }
  | { type: "has"; key: string; value?: unknown }
  | { type: "hasLabel"; label: string | string[] }
  | { type: "hasId"; id: string | string[] }
  | { type: "values"; keys?: string | string[] }
  | { type: "label" }
  | { type: "id" }
  | { type: "properties" }
  | { type: "limit"; n: number }
  | { type: "skip"; n: number }
  | { type: "range"; start: number; end: number }
  | { type: "dedup" }
  | { type: "withPath" };

export class GremlinQuery {
  private storage: GraphioStorage;
  private steps: QueryStep[] = [];
  private queryType: QueryType = QueryType.VERTICES;

  constructor(
    storage: GraphioStorage,
    steps: QueryStep[] = [],
    queryType: QueryType = QueryType.VERTICES
  ) {
    this.storage = storage;
    this.steps = steps;
    this.queryType = queryType;
  }

  private clone(newStep?: QueryStep, newType?: QueryType): GremlinQuery {
    return new GremlinQuery(
      this.storage,
      newStep ? [...this.steps, newStep] : [...this.steps],
      newType ?? this.queryType
    );
  }

  V(ids?: string | string[]): GremlinQuery {
    return this.clone({ type: "V", ids }, QueryType.VERTICES);
  }

  E(): GremlinQuery {
    return this.clone({ type: "E" }, QueryType.EDGES);
  }

  out(label?: string): GremlinQuery {
    return this.clone({ type: "out", label }, QueryType.VERTICES);
  }

  in(label?: string): GremlinQuery {
    return this.clone({ type: "in", label }, QueryType.VERTICES);
  }

  both(label?: string): GremlinQuery {
    return this.clone({ type: "both", label }, QueryType.VERTICES);
  }

  outE(label?: string): GremlinQuery {
    return this.clone({ type: "outE", label }, QueryType.EDGES);
  }

  inE(label?: string): GremlinQuery {
    return this.clone({ type: "inE", label }, QueryType.EDGES);
  }

  bothE(label?: string): GremlinQuery {
    return this.clone({ type: "bothE", label }, QueryType.EDGES);
  }

  inV(): GremlinQuery {
    return this.clone({ type: "inV" }, QueryType.VERTICES);
  }

  outV(): GremlinQuery {
    return this.clone({ type: "outV" }, QueryType.VERTICES);
  }

  otherV(): GremlinQuery {
    return this.clone({ type: "otherV" }, QueryType.VERTICES);
  }

  has(key: string, value?: unknown): GremlinQuery {
    return this.clone({ type: "has", key, value });
  }

  hasLabel(label: string | string[]): GremlinQuery {
    return this.clone({ type: "hasLabel", label });
  }

  hasId(id: string | string[]): GremlinQuery {
    return this.clone({ type: "hasId", id });
  }

  values(keys?: string | string[]): GremlinQuery {
    return this.clone({ type: "values", keys }, QueryType.VALUES);
  }

  label(): GremlinQuery {
    return this.clone({ type: "label" }, QueryType.LABELS);
  }

  id(): GremlinQuery {
    return this.clone({ type: "id" }, QueryType.IDS);
  }

  properties(): GremlinQuery {
    return this.clone({ type: "properties" }, QueryType.PROPERTIES);
  }

  limit(n: number): GremlinQuery {
    return this.clone({ type: "limit", n });
  }

  skip(n: number): GremlinQuery {
    return this.clone({ type: "skip", n });
  }

  range(start: number, end: number): GremlinQuery {
    return this.clone({ type: "range", start, end });
  }

  dedup(): GremlinQuery {
    return this.clone({ type: "dedup" });
  }

  withPath(): GremlinQuery {
    return this.clone({ type: "withPath" });
  }

  async toArray(): Promise<QueryElement[]> {
    const results: QueryElement[] = [];
    for await (const item of this) {
      results.push(item);
    }
    return results;
  }

  async first(): Promise<QueryElement | undefined> {
    for await (const item of this) {
      return item;
    }
    return undefined;
  }

  async count(): Promise<number> {
    let count = 0;
    for await (const _ of this) {
      count++;
    }
    return count;
  }

  async forEach(
    fn: (item: QueryElement) => void | Promise<void>
  ): Promise<void> {
    for await (const item of this) {
      await fn(item);
    }
  }

  async *[Symbol.asyncIterator](): AsyncIterableIterator<QueryElement> {
    yield* this.execute();
  }

  private async *execute(): AsyncIterableIterator<QueryElement> {
    const pathEnabled = this.steps.some((s) => s.type === "withPath");

    // Pipeline factory: ogni volta che eseguiamo, ricostruiamo la pipeline
    let current: AsyncIterable<QueryElement> = this.getVertices(
      undefined,
      pathEnabled
    ); // Default source

    let skipVal = 0;
    let limitVal = Infinity;
    let rangeS = -1;
    let rangeE = -1;

    for (let i = 0; i < this.steps.length; i++) {
      const step = this.steps[i];
      switch (step.type) {
        case "V":
          current = this.getVertices(step.ids, pathEnabled);
          break;
        case "E":
          current = this.getEdges();
          break;
        case "out":
          current = this.traverseOut(current, step.label, pathEnabled);
          break;
        case "in":
          current = this.traverseIn(current, step.label, pathEnabled);
          break;
        case "both":
          current = this.traverseBoth(current, step.label, pathEnabled);
          break;
        case "outE":
          current = this.getOutEdges(current, step.label);
          break;
        case "inE":
          current = this.getInEdges(current, step.label);
          break;
        case "bothE":
          current = this.getBothEdges(current, step.label);
          break;
        case "inV":
          current = this.getInVertices(current, pathEnabled);
          break;
        case "outV":
          current = this.getOutVertices(current, pathEnabled);
          break;
        case "otherV":
          current = this.getOtherVertices(current, i, pathEnabled);
          break;
        case "has":
          current = this.filterHas(current, step.key, step.value);
          break;
        case "hasLabel":
          current = this.filterLabel(current, step.label);
          break;
        case "hasId":
          current = this.filterId(current, step.id);
          break;
        case "values":
          current = this.extractValues(current, step.keys);
          break;
        case "label":
          current = this.extractLabels(current);
          break;
        case "id":
          current = this.extractIds(current);
          break;
        case "properties":
          current = this.extractProperties(current);
          break;
        case "limit":
          limitVal = step.n;
          break;
        case "skip":
          skipVal = step.n;
          break;
        case "range":
          rangeS = step.start;
          rangeE = step.end;
          break;
        case "dedup":
          current = this.filterDedup(current);
          break;
      }
    }

    // Applicazione filtri di range/skip/limit alla fine della pipeline
    let index = 0;
    let yielded = 0;

    for await (const item of current) {
      if (skipVal > 0) {
        skipVal--;
        continue;
      }

      if (rangeS >= 0 && index < rangeS) {
        index++;
        continue;
      }

      if (rangeE >= 0 && index >= rangeE) {
        break;
      }

      if (yielded >= limitVal) {
        break;
      }

      yield item;
      index++;
      yielded++;
    }
  }

  private async *getVertices(
    ids?: string | string[],
    pathEnabled = false
  ): AsyncIterableIterator<Vertex> {
    if (ids !== undefined) {
      const idArray = Array.isArray(ids) ? ids : [ids];
      for (const id of idArray) {
        const vertex = await this.storage.getVertex(id);
        if (vertex) {
          yield pathEnabled ? { ...vertex, path: vertex.id } : vertex;
        }
      }
    } else {
      for await (const vertex of this.storage.getVertices()) {
        yield pathEnabled ? { ...vertex, path: vertex.id } : vertex;
      }
    }
  }

  private async *getEdges(): AsyncIterableIterator<Edge> {
    yield* this.storage.getEdges();
  }

  private async *traverseOut(
    source: AsyncIterable<QueryElement>,
    label?: string,
    pathEnabled = false
  ): AsyncIterableIterator<Vertex> {
    for await (const item of source) {
      if (this.isVertex(item)) {
        for await (const edge of this.storage.getEdgesByFrom(item.id, label)) {
          const vertex = await this.storage.getVertex(edge.to);
          if (vertex) {
            if (pathEnabled) {
              yield { ...vertex, path: `${item.path}/${vertex.id}` };
            } else {
              yield vertex;
            }
          }
        }
      }
    }
  }

  private async *traverseIn(
    source: AsyncIterable<QueryElement>,
    label?: string,
    pathEnabled = false
  ): AsyncIterableIterator<Vertex> {
    for await (const item of source) {
      if (this.isVertex(item)) {
        for await (const edge of this.storage.getEdgesByTo(item.id, label)) {
          const vertex = await this.storage.getVertex(edge.from);
          if (vertex) {
            if (pathEnabled) {
              yield { ...vertex, path: `${item.path}/${vertex.id}` };
            } else {
              yield vertex;
            }
          }
        }
      }
    }
  }

  private async *traverseBoth(
    source: AsyncIterable<QueryElement>,
    label?: string,
    pathEnabled = false
  ): AsyncIterableIterator<Vertex> {
    for await (const item of source) {
      if (this.isVertex(item)) {
        for await (const edge of this.storage.getEdgesByFrom(item.id, label)) {
          const vertex = await this.storage.getVertex(edge.to);
          if (vertex) {
            if (pathEnabled) {
              yield { ...vertex, path: `${item.path}/${vertex.id}` };
            } else {
              yield vertex;
            }
          }
        }
        for await (const edge of this.storage.getEdgesByTo(item.id, label)) {
          const vertex = await this.storage.getVertex(edge.from);
          if (vertex) {
            if (pathEnabled) {
              yield { ...vertex, path: `${item.path}/${vertex.id}` };
            } else {
              yield vertex;
            }
          }
        }
      }
    }
  }

  private async *getOutEdges(
    source: AsyncIterable<QueryElement>,
    label?: string
  ): AsyncIterableIterator<Edge> {
    for await (const item of source) {
      if (this.isVertex(item)) {
        yield* this.storage.getEdgesByFrom(item.id, label);
      }
    }
  }

  private async *getInEdges(
    source: AsyncIterable<QueryElement>,
    label?: string
  ): AsyncIterableIterator<Edge> {
    for await (const item of source) {
      if (this.isVertex(item)) {
        yield* this.storage.getEdgesByTo(item.id, label);
      }
    }
  }

  private async *getBothEdges(
    source: AsyncIterable<QueryElement>,
    label?: string
  ): AsyncIterableIterator<Edge> {
    for await (const item of source) {
      if (this.isVertex(item)) {
        yield* this.storage.getEdgesByFrom(item.id, label);
        yield* this.storage.getEdgesByTo(item.id, label);
      }
    }
  }

  private async *getInVertices(
    source: AsyncIterable<QueryElement>,
    pathEnabled = false
  ): AsyncIterableIterator<Vertex> {
    for await (const item of source) {
      if (this.isEdge(item)) {
        const vertex = await this.storage.getVertex(item.to);
        if (vertex) {
          yield pathEnabled ? { ...vertex, path: vertex.id } : vertex;
        }
      }
    }
  }

  private async *getOutVertices(
    source: AsyncIterable<QueryElement>,
    pathEnabled = false
  ): AsyncIterableIterator<Vertex> {
    for await (const item of source) {
      if (this.isEdge(item)) {
        const vertex = await this.storage.getVertex(item.from);
        if (vertex) {
          yield pathEnabled ? { ...vertex, path: vertex.id } : vertex;
        }
      }
    }
  }

  private async *getOtherVertices(
    source: AsyncIterable<QueryElement>,
    stepIndex: number,
    pathEnabled = false
  ): AsyncIterableIterator<Vertex> {
    const lastStep = this.steps[stepIndex - 1];
    const isFromInE = lastStep?.type === "inE" || lastStep?.type === "outV";

    for await (const item of source) {
      if (this.isEdge(item)) {
        const vertexId = isFromInE ? item.to : item.from;
        const vertex = await this.storage.getVertex(vertexId);
        if (vertex) {
          yield pathEnabled ? { ...vertex, path: vertex.id } : vertex;
        }
      } else if (this.isVertex(item)) {
        for await (const edge of this.storage.getEdgesByFrom(item.id)) {
          const otherVertex = await this.storage.getVertex(edge.to);
          if (otherVertex) {
            if (pathEnabled) {
              yield { ...otherVertex, path: `${item.path}/${otherVertex.id}` };
            } else {
              yield otherVertex;
            }
          }
        }
        for await (const edge of this.storage.getEdgesByTo(item.id)) {
          const otherVertex = await this.storage.getVertex(edge.from);
          if (otherVertex) {
            if (pathEnabled) {
              yield { ...otherVertex, path: `${item.path}/${otherVertex.id}` };
            } else {
              yield otherVertex;
            }
          }
        }
      }
    }
  }

  private async *filterHas(
    source: AsyncIterable<QueryElement>,
    key: string,
    value?: unknown
  ): AsyncIterableIterator<QueryElement> {
    for await (const item of source) {
      if (this.isVertex(item)) {
        if (value === undefined) {
          if (key in item.properties || key === "label" || key === "id")
            yield item;
        } else {
          if (key === "label" && item.label === value) yield item;
          else if (key === "id" && item.id === value) yield item;
          else if (item.properties[key] === value) yield item;
        }
      } else if (this.isEdge(item)) {
        if (value === undefined) {
          if (key === "label" || key === "from" || key === "to") yield item;
        } else {
          if (key === "label" && item.label === value) yield item;
          else if (key === "from" && item.from === value) yield item;
          else if (key === "to" && item.to === value) yield item;
        }
      }
    }
  }

  private async *filterLabel(
    source: AsyncIterable<QueryElement>,
    label: string | string[]
  ): AsyncIterableIterator<QueryElement> {
    const labels = Array.isArray(label) ? label : [label];
    const labelSet = new Set(labels);
    for await (const item of source) {
      if (
        (this.isVertex(item) || this.isEdge(item)) &&
        labelSet.has(item.label)
      ) {
        yield item;
      }
    }
  }

  private async *filterId(
    source: AsyncIterable<QueryElement>,
    id: string | string[]
  ): AsyncIterableIterator<QueryElement> {
    const ids = Array.isArray(id) ? id : [id];
    const idSet = new Set(ids);
    for await (const item of source) {
      if (this.isVertex(item) && idSet.has(item.id)) {
        yield item;
      } else if (this.isEdge(item)) {
        if (idSet.has(item.from) || idSet.has(item.to)) yield item;
      }
    }
  }

  private async *extractValues(
    source: AsyncIterable<QueryElement>,
    keys?: string | string[]
  ): AsyncIterableIterator<unknown> {
    const keyArray = keys ? (Array.isArray(keys) ? keys : [keys]) : undefined;
    for await (const item of source) {
      if (this.isVertex(item)) {
        if (keyArray) {
          for (const key of keyArray) {
            if (key in item.properties) yield item.properties[key];
          }
        } else {
          yield* Object.values(item.properties);
        }
      }
    }
  }

  private async *extractLabels(
    source: AsyncIterable<QueryElement>
  ): AsyncIterableIterator<string> {
    for await (const item of source) {
      if (this.isVertex(item) || this.isEdge(item)) yield item.label;
    }
  }

  private async *extractIds(
    source: AsyncIterable<QueryElement>
  ): AsyncIterableIterator<string> {
    for await (const item of source) {
      if (this.isVertex(item)) yield item.id;
      else if (this.isEdge(item)) {
        yield item.from;
        yield item.to;
      }
    }
  }

  private async *extractProperties(
    source: AsyncIterable<QueryElement>
  ): AsyncIterableIterator<Record<string, unknown>> {
    for await (const item of source) {
      if (this.isVertex(item)) yield item.properties;
    }
  }

  private async *filterDedup(
    source: AsyncIterable<QueryElement>
  ): AsyncIterableIterator<QueryElement> {
    const seen = new Set<unknown>();
    for await (const item of source) {
      let key: unknown = item;
      if (this.isVertex(item)) key = `v:${item.id}`;
      else if (this.isEdge(item))
        key = `e:${item.from}-${item.to}-${item.label}`;

      if (!seen.has(key)) {
        seen.add(key);
        yield item;
      }
    }
  }

  private isVertex(item: QueryElement): item is Vertex {
    return (
      typeof item === "object" &&
      item !== null &&
      "id" in item &&
      "label" in item &&
      "properties" in item
    );
  }

  private isEdge(item: QueryElement): item is Edge {
    return (
      typeof item === "object" &&
      item !== null &&
      "from" in item &&
      "to" in item &&
      "label" in item &&
      !("properties" in item)
    );
  }
}
