/**
 * Funktionstests fuer scanAllWorkflows()/scanAllFolders() in
 * utils/twowaySyncUtils.ts.
 *
 * Auf einem neuen RunPod-Pod (neue URL = leere indexdb) zeigte die Liste alle
 * Dateien von der Platte, aber keine liess sich oeffnen ("Workflow not
 * found!"): workflow.get() liest nur die indexdb, und die Liste trug dort
 * nichts ein.
 */
import { test, mock, before, beforeEach } from "node:test";
import assert from "node:assert/strict";

const db = new Map<string, any>();
let dateien: any[] = [];
let scan: typeof import("../../ui/src/utils/twowaySyncUtils");

before(async () => {
  const src = (p: string) => new URL(`../../ui/src/${p}`, import.meta.url).href;
  mock.module(src("apis/TwowaySyncApi.ts"), {
    namedExports: { scanLocalFiles: async () => dateien },
  });
  mock.module(src("db-tables/WorkspaceDB.ts"), {
    namedExports: { isFolder: (x: any) => x.type === "folder" },
  });
  mock.module(src("utils.ts"), {
    namedExports: { sortFileItem: (x: any) => x },
  });
  mock.module(src("db-tables/indexdb.ts"), {
    namedExports: {
      indexdb: {
        workflows: {
          bulkGet: async (ids: string[]) => ids.map((id) => db.get(id)),
          bulkAdd: async (rows: any[]) => {
            for (const r of rows) if (!db.has(r.id)) db.set(r.id, r);
          },
          update: async (id: string, change: any) =>
            db.set(id, { ...db.get(id), ...change }),
        },
      },
    },
  });
  scan = await import("../../ui/src/utils/twowaySyncUtils");
});

beforeEach(() => {
  db.clear();
  dateien = [
    { type: "folder", name: "Krea", relPath: "Krea", createTime: 1, updateTime: 1 },
    { type: "workflow", id: "a", name: "oben.json", relPath: "oben.json", json: "{}", createTime: 1, updateTime: 5 },
    { type: "workflow", id: "b", name: "tief.json", relPath: "Krea/tief.json", json: "{}", createTime: 1, updateTime: 6 },
  ];
});

test("leere indexdb: Dateien landen darin, ohne .json und mit Ordner", async () => {
  const liste = await scan.scanAllWorkflows();
  assert.deepEqual(
    liste.map((w) => [w.id, w.name, w.parentFolderID, w.updateTime]),
    [["a", "oben", "", 5], ["b", "tief", "Krea", 6]],
  );
  assert.equal(db.get("b").name, "tief");
  assert.equal(db.get("b").parentFolderID, "Krea");
});

test("vorhandener Eintrag behaelt Tags und Zeit, folgt aber dem Dateinamen", async () => {
  db.set("a", { id: "a", name: "alt", tags: ["x"], updateTime: 99 });
  const [a] = await scan.scanAllWorkflows();
  assert.deepEqual([a.name, a.tags, a.updateTime], ["oben", ["x"], 99]);
  assert.deepEqual([db.get("a").name, db.get("a").tags], ["oben", ["x"]]);
});

test("Ordner kommen von der Platte, ID ist der relative Pfad", async () => {
  const ordner = await scan.scanAllFolders();
  assert.deepEqual(ordner.map((o) => [o.id, o.name, o.parentFolderID]), [["Krea", "Krea", ""]]);
});
