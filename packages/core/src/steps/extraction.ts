import { type QueryElement, isVertex, isEdge } from "../types.ts";

export async function* extractValues(
  source: AsyncIterable<QueryElement>,
  keys?: string | string[]
): AsyncIterableIterator<unknown> {
  const keyArray = keys ? (Array.isArray(keys) ? keys : [keys]) : undefined;
  for await (const item of source) {
    if (!isVertex(item)) continue;

    if (keyArray) {
      for (const key of keyArray) {
        if (key in item.properties) yield item.properties[key];
      }
      continue;
    }
    yield* Object.values(item.properties);
  }
}

export async function* extractLabels(
  source: AsyncIterable<QueryElement>
): AsyncIterableIterator<string> {
  for await (const item of source) {
    if (isVertex(item) || isEdge(item)) yield item.label;
  }
}

export async function* extractIds(
  source: AsyncIterable<QueryElement>
): AsyncIterableIterator<string> {
  for await (const item of source) {
    if (isVertex(item)) {
      yield item.id;
      continue;
    }
    if (isEdge(item)) {
      yield item.from;
      yield item.to;
    }
  }
}

export async function* extractProperties(
  source: AsyncIterable<QueryElement>
): AsyncIterableIterator<Record<string, unknown>> {
  for await (const item of source) {
    if (isVertex(item)) yield item.properties;
  }
}
