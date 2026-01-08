import { type GraphioStorage } from "./storage.ts";
import {
  type Edge,
  type Vertex,
  type QueryElement,
  type QueryStep,
  QueryType,
} from "./types.ts";
import * as traversal from "./steps/traversal.ts";
import * as filter from "./steps/filter.ts";
import * as extraction from "./steps/extraction.ts";

export class GremlinQuery<T = any> {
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

  private clone<NewT = T>(
    newStep?: QueryStep,
    newType?: QueryType
  ): GremlinQuery<NewT> {
    return new GremlinQuery<NewT>(
      this.storage,
      newStep ? [...this.steps, newStep] : [...this.steps],
      newType ?? this.queryType
    );
  }

  V(ids?: string | string[]): GremlinQuery<Vertex> {
    return this.clone<Vertex>({ type: "V", ids }, QueryType.VERTICES);
  }

  E(): GremlinQuery<Edge> {
    return this.clone<Edge>({ type: "E" }, QueryType.EDGES);
  }

  out(label?: string): GremlinQuery<Vertex> {
    return this.clone<Vertex>({ type: "out", label }, QueryType.VERTICES);
  }

  in(label?: string): GremlinQuery<Vertex> {
    return this.clone<Vertex>({ type: "in", label }, QueryType.VERTICES);
  }

  both(label?: string): GremlinQuery<Vertex> {
    return this.clone<Vertex>({ type: "both", label }, QueryType.VERTICES);
  }

  outE(label?: string): GremlinQuery<Edge> {
    return this.clone<Edge>({ type: "outE", label }, QueryType.EDGES);
  }

  inE(label?: string): GremlinQuery<Edge> {
    return this.clone<Edge>({ type: "inE", label }, QueryType.EDGES);
  }

  bothE(label?: string): GremlinQuery<Edge> {
    return this.clone<Edge>({ type: "bothE", label }, QueryType.EDGES);
  }

  inV(): GremlinQuery<Vertex> {
    return this.clone<Vertex>({ type: "inV" }, QueryType.VERTICES);
  }

  outV(): GremlinQuery<Vertex> {
    return this.clone<Vertex>({ type: "outV" }, QueryType.VERTICES);
  }

  otherV(): GremlinQuery<Vertex> {
    return this.clone<Vertex>({ type: "otherV" }, QueryType.VERTICES);
  }

  has(key: string, value?: unknown): GremlinQuery<T> {
    return this.clone({ type: "has", key, value });
  }

  hasLabel(label: string | string[]): GremlinQuery<T> {
    return this.clone({ type: "hasLabel", label });
  }

  hasId(id: string | string[]): GremlinQuery<T> {
    return this.clone({ type: "hasId", id });
  }

  values(keys?: string | string[]): GremlinQuery<any> {
    return this.clone<any>({ type: "values", keys }, QueryType.VALUES);
  }

  label(): GremlinQuery<string> {
    return this.clone<string>({ type: "label" }, QueryType.LABELS);
  }

  id(): GremlinQuery<string> {
    return this.clone<string>({ type: "id" }, QueryType.IDS);
  }

  properties(): GremlinQuery<Record<string, any>> {
    return this.clone<Record<string, any>>(
      { type: "properties" },
      QueryType.PROPERTIES
    );
  }

  limit(n: number): GremlinQuery<T> {
    return this.clone({ type: "limit", n });
  }

  skip(n: number): GremlinQuery<T> {
    return this.clone({ type: "skip", n });
  }

  range(start: number, end: number): GremlinQuery<T> {
    return this.clone({ type: "range", start, end });
  }

  dedup(): GremlinQuery<T> {
    return this.clone({ type: "dedup" });
  }

  withPath(): GremlinQuery<T> {
    return this.clone({ type: "withPath" });
  }

  async toArray(): Promise<T[]> {
    const results: T[] = [];
    for await (const item of this) {
      results.push(item as T);
    }
    return results;
  }

  async first(): Promise<T | undefined> {
    for await (const item of this) {
      return item as T;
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

  async forEach(fn: (item: T) => void | Promise<void>): Promise<void> {
    for await (const item of this) {
      await fn(item as T);
    }
  }

  async *[Symbol.asyncIterator](): AsyncIterableIterator<T> {
    yield* this.execute() as AsyncIterableIterator<T>;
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
          current = traversal.traverseOut(
            this.storage,
            current,
            step.label,
            pathEnabled
          );
          break;
        case "in":
          current = traversal.traverseIn(
            this.storage,
            current,
            step.label,
            pathEnabled
          );
          break;
        case "both":
          current = traversal.traverseBoth(
            this.storage,
            current,
            step.label,
            pathEnabled
          );
          break;
        case "outE":
          current = traversal.getOutEdges(this.storage, current, step.label);
          break;
        case "inE":
          current = traversal.getInEdges(this.storage, current, step.label);
          break;
        case "bothE":
          current = traversal.getBothEdges(this.storage, current, step.label);
          break;
        case "inV":
          current = traversal.getInVertices(this.storage, current, pathEnabled);
          break;
        case "outV":
          current = traversal.getOutVertices(
            this.storage,
            current,
            pathEnabled
          );
          break;
        case "otherV": {
          const lastStep = this.steps[i - 1];
          const isFromInE =
            lastStep?.type === "inE" || lastStep?.type === "outV";
          current = traversal.getOtherVertices(
            this.storage,
            current,
            isFromInE,
            pathEnabled
          );
          break;
        }
        case "has":
          current = filter.filterHas(current, step.key, step.value);
          break;
        case "hasLabel":
          current = filter.filterLabel(current, step.label);
          break;
        case "hasId":
          current = filter.filterId(current, step.id);
          break;
        case "values":
          current = extraction.extractValues(current, step.keys);
          break;
        case "label":
          current = extraction.extractLabels(current);
          break;
        case "id":
          current = extraction.extractIds(current);
          break;
        case "properties":
          current = extraction.extractProperties(current);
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
          current = filter.filterDedup(current);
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
      return;
    }

    for await (const vertex of this.storage.getVertices()) {
      yield pathEnabled ? { ...vertex, path: vertex.id } : vertex;
    }
  }

  private async *getEdges(): AsyncIterableIterator<Edge> {
    yield* this.storage.getEdges();
  }
}
