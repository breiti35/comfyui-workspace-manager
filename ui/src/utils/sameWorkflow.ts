import { COMFYSPACE_TRACKING_FIELD_NAME } from "../const";

const RANDOM_SEED = new Set([
  "randomize",
  "increment",
  "decrement",
  "increment-wrap",
]);

/** A seed ComfyUI rerolls on every run is not an edit by the user. */
function normWidgets(values: unknown) {
  if (!Array.isArray(values)) return values;
  return values.map((v, i) =>
    typeof v === "number" && RANDOM_SEED.has(values[i + 1]) ? null : v,
  );
}

const byId = (a: any, b: any) =>
  String(a?.id ?? a?.[0]).localeCompare(String(b?.id ?? b?.[0]), undefined, {
    numeric: true,
  });

/**
 * Only what the user edits. Panning, zooming, running or clicking a node
 * (moves it to the front) changes the serialized graph as well.
 */
function normGraph(graph: any): any {
  const {
    id: _id,
    revision: _rev,
    version: _ver,
    last_node_id: _n,
    last_link_id: _l,
    state: _s,
    nodes,
    links,
    extra,
    definitions,
    ...rest
  } = graph ?? {};
  const {
    [COMFYSPACE_TRACKING_FIELD_NAME]: _own,
    ds: _ds,
    frontendVersion: _fv,
    workflowRendererVersion: _rv,
    ...extraRest
  } = extra ?? {};
  return {
    ...rest,
    nodes: (nodes ?? [])
      .map(({ order: _o, ...n }: any) => ({
        ...n,
        widgets_values: normWidgets(n.widgets_values),
      }))
      .sort(byId),
    links: [...(links ?? [])].sort(byId),
    extra: extraRest,
    ...(definitions?.subgraphs && {
      definitions: {
        ...definitions,
        subgraphs: definitions.subgraphs
          .map((s: any) => ({ subgraphId: s.id, ...normGraph(s) }))
          .sort((a: any, b: any) =>
            String(a.subgraphId).localeCompare(String(b.subgraphId)),
          ),
      },
    }),
  };
}

/** Key order carries no meaning, so it must not count as a change. */
function stable(value: any): any {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((k) => [k, stable(value[k])]),
    );
  }
  return value;
}

const fingerprint = (graph: unknown) =>
  // round trip drops undefined values, like in the saved file
  JSON.stringify(stable(normGraph(JSON.parse(JSON.stringify(graph)))));

/** Checked after every click, so the saved side is only worked out once. */
const memo = new Map<string, string>();
function savedFingerprint(savedJson: string) {
  let print = memo.get(savedJson);
  if (print === undefined) {
    print = fingerprint(JSON.parse(savedJson));
    if (memo.size >= 3) memo.delete(memo.keys().next().value!);
    memo.set(savedJson, print);
  }
  return print;
}

/**
 * Does the canvas still show the saved workflow? Our own bookkeeping in
 * extra.workspace_info is ignored: saving adds fields to the file (saveLock,
 * cloudID, ...) that the graph on the canvas does not have, which made every
 * saved workflow look unsaved after a page reload.
 */
export function sameWorkflow(savedJson: string | undefined, graph: unknown) {
  if (!savedJson) return false;
  try {
    return savedFingerprint(savedJson) === fingerprint(graph);
  } catch {
    return false;
  }
}
