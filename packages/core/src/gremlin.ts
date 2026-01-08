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
