export type Vertex = {
  id: string;
  label: string;
  properties: Record<string, unknown>;
  path?: string;
};

export type Edge = {
  from: string;
  to: string;
  label: string;
};

export type QueryElement = Vertex | Edge | string | unknown;

export const QueryType = {
  VERTICES: "VERTICES",
  EDGES: "EDGES",
  VALUES: "VALUES",
  LABELS: "LABELS",
  IDS: "IDS",
  PROPERTIES: "PROPERTIES",
} as const;

export type QueryType = (typeof QueryType)[keyof typeof QueryType];

export type QueryStep =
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

export function isVertex(item: QueryElement): item is Vertex {
  return (
    typeof item === "object" &&
    item !== null &&
    "id" in item &&
    "label" in item &&
    "properties" in item
  );
}

export function isEdge(item: QueryElement): item is Edge {
  return (
    typeof item === "object" &&
    item !== null &&
    "from" in item &&
    "to" in item &&
    "label" in item &&
    !("properties" in item)
  );
}
