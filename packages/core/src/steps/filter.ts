import { type QueryElement, isVertex, isEdge } from "../types";

export async function* filterHas(
  source: AsyncIterable<QueryElement>,
  key: string,
  value?: unknown
): AsyncIterableIterator<QueryElement> {
  for await (const item of source) {
    if (isVertex(item)) {
      if (value === undefined) {
        if (key in item.properties || key === "label" || key === "id")
          yield item;
        continue;
      }
      if (key === "label" && item.label === value) yield item;
      else if (key === "id" && item.id === value) yield item;
      else if (item.properties[key] === value) yield item;
      continue;
    }

    if (isEdge(item)) {
      if (value === undefined) {
        if (key === "label" || key === "from" || key === "to") yield item;
        continue;
      }
      if (key === "label" && item.label === value) yield item;
      else if (key === "from" && item.from === value) yield item;
      else if (key === "to" && item.to === value) yield item;
    }
  }
}

export async function* filterLabel(
  source: AsyncIterable<QueryElement>,
  label: string | string[]
): AsyncIterableIterator<QueryElement> {
  const labels = Array.isArray(label) ? label : [label];
  const labelSet = new Set(labels);
  for await (const item of source) {
    if (!isVertex(item) && !isEdge(item)) continue;
    if (labelSet.has(item.label)) yield item;
  }
}

export async function* filterId(
  source: AsyncIterable<QueryElement>,
  id: string | string[]
): AsyncIterableIterator<QueryElement> {
  const ids = Array.isArray(id) ? id : [id];
  const idSet = new Set(ids);
  for await (const item of source) {
    if (isVertex(item)) {
      if (idSet.has(item.id)) yield item;
      continue;
    }
    if (isEdge(item)) {
      if (idSet.has(item.from) || idSet.has(item.to)) yield item;
    }
  }
}

export async function* filterDedup(
  source: AsyncIterable<QueryElement>
): AsyncIterableIterator<QueryElement> {
  const seen = new Set<unknown>();
  for await (const item of source) {
    let key: unknown = item;
    if (isVertex(item)) key = `v:${item.id}`;
    else if (isEdge(item)) key = `e:${item.from}-${item.to}-${item.label}`;

    if (!seen.has(key)) {
      seen.add(key);
      yield item;
    }
  }
}
