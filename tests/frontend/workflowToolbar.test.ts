/**
 * Folder select of the workflow tool row ("Recent" is one of its entries) and
 * the answer of "Open save folder".
 */
import { test, mock } from "node:test";
import assert from "node:assert/strict";

import {
  matchesFolderSel,
  RECENT,
  ROOT,
  selectedFolderId,
} from "../../ui/src/library/workflowFilter.ts";

let answer: (route: string) => Response = () => new Response("{}");
mock.module("../../ui/src/utils/comfyapp.ts", {
  namedExports: {
    app: {},
    api: { fetchApi: async (route: string) => answer(route) },
  },
});
const { openWorkflowsFolder } = await import("../../ui/src/Api.ts");

test("only real folders count as selected folder", () => {
  assert.equal(selectedFolderId("abc"), "abc");
  for (const sel of ["", ROOT, RECENT])
    assert.equal(selectedFolderId(sel), undefined);
});

test("folder select filters all, root, recent and folder", () => {
  const now = 100 * 86400000;
  const old = { parentFolderID: "a", updateTime: 0 };
  const opened = { updateTime: 0, lastOpenedTime: now - 86400000 };
  const inA = (id: string) => id === "a";
  const none = () => false;
  assert.ok(matchesFolderSel(old, "", inA, now));
  assert.ok(matchesFolderSel(old, "a", inA, now));
  assert.ok(!matchesFolderSel(old, ROOT, inA, now));
  assert.ok(matchesFolderSel(opened, ROOT, none, now));
  assert.ok(matchesFolderSel(opened, RECENT, none, now));
  assert.ok(!matchesFolderSel(old, RECENT, inA, now));
});

test("open save folder reports the path only when it failed", async () => {
  answer = () => new Response(JSON.stringify("open successfully"));
  assert.equal(await openWorkflowsFolder(), null);

  answer = (route) =>
    route.endsWith("get_my_workflows_dir")
      ? new Response(JSON.stringify({ path: "/workspace/flows" }))
      : new Response(JSON.stringify({ error: "no browser" }), { status: 501 });
  assert.deepEqual(await openWorkflowsFolder(), {
    path: "/workspace/flows",
    error: "no browser",
  });

  answer = () => {
    throw new Error("offline");
  };
  assert.deepEqual(await openWorkflowsFolder(), { error: "offline" });
});
