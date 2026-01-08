import { type GraphioStorage } from "./storage";
import {
  type Edge,
  type Vertex,
  type QueryElement,
  type QueryStep,
  QueryType,
} from "./types";
import * as traversal from "./steps/traversal";
import * as filter from "./steps/filter";
import * as extraction from "./steps/extraction";

/**
 * Represents a Gremlin-like graph query.
 * @template T The type of elements in the current query stream.
 */
export class GremlinQuery<T = any> {
  private storage: GraphioStorage;
  private steps: QueryStep[] = [];
  private queryType: QueryType = QueryType.VERTICES;

  /**
   * Creates a new GremlinQuery instance.
   * @param storage The storage to query against.
   * @param steps Initial steps for the query.
   * @param queryType Initial query type.
   */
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

  /**
   * Starts the query from vertices.
   * @param ids Optional vertex ID or IDs to start from.
   */
  V(ids?: string | string[]): GremlinQuery<Vertex> {
    return this.clone<Vertex>({ type: "V", ids }, QueryType.VERTICES);
  }

  /**
   * Starts the query from all edges.
   */
  E(): GremlinQuery<Edge> {
    return this.clone<Edge>({ type: "E" }, QueryType.EDGES);
  }

  /**
   * Traverses to outgoing adjacent vertices.
   * @param label Optional edge label to filter by.
   */
  out(label?: string): GremlinQuery<Vertex> {
    return this.clone<Vertex>({ type: "out", label }, QueryType.VERTICES);
  }

  /**
   * Traverses to incoming adjacent vertices.
   * @param label Optional edge label to filter by.
   */
  in(label?: string): GremlinQuery<Vertex> {
    return this.clone<Vertex>({ type: "in", label }, QueryType.VERTICES);
  }

  /**
   * Traverses to both incoming and outgoing adjacent vertices.
   * @param label Optional edge label to filter by.
   */
  both(label?: string): GremlinQuery<Vertex> {
    return this.clone<Vertex>({ type: "both", label }, QueryType.VERTICES);
  }

  /**
   * Traverses to outgoing incident edges.
   * @param label Optional edge label to filter by.
   */
  outE(label?: string): GremlinQuery<Edge> {
    return this.clone<Edge>({ type: "outE", label }, QueryType.EDGES);
  }

  /**
   * Traverses to incoming incident edges.
   * @param label Optional edge label to filter by.
   */
  inE(label?: string): GremlinQuery<Edge> {
    return this.clone<Edge>({ type: "inE", label }, QueryType.EDGES);
  }

  /**
   * Traverses to both incoming and outgoing incident edges.
   * @param label Optional edge label to filter by.
   */
  bothE(label?: string): GremlinQuery<Edge> {
    return this.clone<Edge>({ type: "bothE", label }, QueryType.EDGES);
  }

  /**
   * Traverses from an edge to its incoming (target) vertex.
   */
  inV(): GremlinQuery<Vertex> {
    return this.clone<Vertex>({ type: "inV" }, QueryType.VERTICES);
  }

  /**
   * Traverses from an edge to its outgoing (source) vertex.
   */
  outV(): GremlinQuery<Vertex> {
    return this.clone<Vertex>({ type: "outV" }, QueryType.VERTICES);
  }

  /**
   * Traverses from an edge to the vertex that was not the source of the traversal.
   */
  otherV(): GremlinQuery<Vertex> {
    return this.clone<Vertex>({ type: "otherV" }, QueryType.VERTICES);
  }

  /**
   * Filters elements by a property key and optionally a value.
   * @param key Property key.
   * @param value Optional property value.
   */
  has(key: string, value?: unknown): GremlinQuery<T> {
    return this.clone({ type: "has", key, value });
  }

  /**
   * Filters elements by their label.
   * @param label Label or labels to filter by.
   */
  hasLabel(label: string | string[]): GremlinQuery<T> {
    return this.clone({ type: "hasLabel", label });
  }

  /**
   * Filters elements by their ID.
   * @param id ID or IDs to filter by.
   */
  hasId(id: string | string[]): GremlinQuery<T> {
    return this.clone({ type: "hasId", id });
  }

  /**
   * Projects the properties of the current elements.
   * @param keys Optional property keys to extract.
   */
  values(keys?: string | string[]): GremlinQuery<any> {
    return this.clone<any>({ type: "values", keys }, QueryType.VALUES);
  }

  /**
   * Projects the label of the current elements.
   */
  label(): GremlinQuery<string> {
    return this.clone<string>({ type: "label" }, QueryType.LABELS);
  }

  /**
   * Projects the ID of the current elements.
   */
  id(): GremlinQuery<string> {
    return this.clone<string>({ type: "id" }, QueryType.IDS);
  }

  /**
   * Projects the entire properties object of the current elements.
   */
  properties(): GremlinQuery<Record<string, any>> {
    return this.clone<Record<string, any>>(
      { type: "properties" },
      QueryType.PROPERTIES
    );
  }

  /**
   * Limits the number of results.
   * @param n Maximum number of elements to return.
   */
  limit(n: number): GremlinQuery<T> {
    return this.clone({ type: "limit", n });
  }

  /**
   * Skips a number of results.
   * @param n Number of elements to skip.
   */
  skip(n: number): GremlinQuery<T> {
    return this.clone({ type: "skip", n });
  }

  /**
   * Returns a range of results.
   * @param start Start index.
   * @param end End index (exclusive).
   */
  range(start: number, end: number): GremlinQuery<T> {
    return this.clone({ type: "range", start, end });
  }

  /**
   * Removes duplicate elements from the stream.
   */
  dedup(): GremlinQuery<T> {
    return this.clone({ type: "dedup" });
  }

  /**
   * Enables path tracking for the current traversal.
   */
  withPath(): GremlinQuery<T> {
    return this.clone({ type: "withPath" });
  }

  /**
   * Executes the query and returns the results as an array.
   */
  async toArray(): Promise<T[]> {
    const results: T[] = [];
    for await (const item of this) {
      results.push(item as T);
    }
    return results;
  }

  /**
   * Executes the query and returns the first result.
   */
  async first(): Promise<T | undefined> {
    for await (const item of this) {
      return item as T;
    }
    return undefined;
  }

  /**
   * Executes the query and returns the total number of results.
   */
  async count(): Promise<number> {
    let count = 0;
    for await (const _ of this) {
      count++;
    }
    return count;
  }

  /**
   * Executes the query and calls a function for each result.
   */
  async forEach(fn: (item: T) => void | Promise<void>): Promise<void> {
    for await (const item of this) {
      await fn(item as T);
    }
  }

  /**
   * Async iterator support for the query.
   */
  async *[Symbol.asyncIterator](): AsyncIterableIterator<T> {
    yield* this.execute() as AsyncIterableIterator<T>;
  }

  private async *execute(): AsyncIterableIterator<QueryElement> {
    const pathEnabled = this.steps.some((s) => s.type === "withPath");

    // Pipeline factory: rebuild the pipeline each time we execute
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

    // Apply range/skip/limit filters at the end of the pipeline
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
