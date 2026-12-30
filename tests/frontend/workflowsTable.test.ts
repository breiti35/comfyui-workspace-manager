/**
 * Funktionstests fuer das Speichern in WorkflowsTable (Two-Way-Sync).
 *
 * Schlug das Schreiben der Datei einmal fehl (RunPod-Proxy 502, Volume voll),
 * stand die neue Fassung trotzdem schon in der indexdb: erneutes Speichern
 * fand "keine Aenderung", schrieb nichts und meldete Erfolg.
 */
import { test, mock, before, beforeEach } from "node:test";
import assert from "node:assert/strict";

const db = new Map<string, any>();
const platte = new Map<string, any>();
let speichernKaputt = false;
let anlegenKaputt = false;
let umbenennenOk = true;
let table: any;

before(async () => {
  const src = (p: string) => new URL(`../../ui/src/${p}`, import.meta.url).href;
  mock.module(src("apis/TwowaySyncApi.ts"), {
    namedExports: {
      TwowaySyncAPI: {
        saveWorkflow: async (w: any) => {
          if (speichernKaputt) throw new Error("HTTP 502");
          platte.set(w.id, { ...w });
        },
        createWorkflow: async (w: any) => {
          if (anlegenKaputt) return undefined;
          platte.set(w.id, { ...w });
          return { name: w.name };
        },
        getFile: async ({ id }: any) =>
          platte.has(id) ? { json: JSON.parse(platte.get(id).json) } : {},
        genFileUniqueName: async (name: string) => name,
        renameWorkflow: async () => umbenennenOk,
        moveWorkflow: async () => umbenennenOk,
      },
    },
  });
  mock.module(src("db-tables/WorkspaceDB.ts"), {
    namedExports: {
      changelogsTable: null,
      foldersTable: null,
      userSettingsTable: { getSetting: async () => true },
    },
  });
  mock.module(src("utils.ts"), { namedExports: { sortFileItem: (x: any) => x } });
  mock.module(src("utils/twowaySyncUtils.ts"), {
    namedExports: { scanAllWorkflows: async () => [], scanMyWorkflowsDir: async () => [] },
  });
  mock.module(src("db-tables/TableBase.ts"), { namedExports: { TableBase: class {} } });
  mock.module(src("db-tables/indexdb.ts"), {
    namedExports: {
      indexdb: {
        workflows: {
          get: async (id: string) => db.get(id),
          add: async (w: any) => void db.set(w.id, w),
          delete: async (id: string) => void db.delete(id),
          update: async (id: string, c: any) => void db.set(id, { ...db.get(id), ...c }),
          bulkAdd: async (rows: any[]) => rows.forEach((r) => db.set(r.id, r)),
        },
      },
    },
  });
  const { WorkflowsTable } = await import("../../ui/src/db-tables/WorkflowsTable");
  table = new WorkflowsTable();
});

beforeEach(() => {
  db.clear();
  platte.clear();
  speichernKaputt = anlegenKaputt = false;
  umbenennenOk = true;
  const w = { id: "a", name: "flow", parentFolderID: "", json: '{"v":1}' };
  db.set("a", { ...w });
  platte.set("a", { ...w });
  table.updateCurWorkflow({ ...w });
});

test("nach fehlgeschlagenem Speichern schreibt der zweite Versuch wirklich", async () => {
  speichernKaputt = true;
  await assert.rejects(table.updateFlow("a", { json: '{"v":2}' }));
  assert.equal(db.get("a").json, '{"v":1}', "indexdb darf nicht vorauseilen");
  assert.equal(table.curWorkflow.json, '{"v":1}');

  speichernKaputt = false;
  await table.updateFlow("a", { json: '{"v":2}' });
  assert.equal(platte.get("a").json, '{"v":2}');
  assert.equal(db.get("a").json, '{"v":2}');
});

test("unbekannter Workflow gilt nicht als gespeichert", async () => {
  await assert.rejects(table.updateFlow("weg", { json: "{}" }));
});

test("fehlgeschlagenes Anlegen hinterlaesst keinen Geister-Eintrag", async () => {
  anlegenKaputt = true;
  assert.equal(await table.createFlow({ id: "neu", name: "x" }), undefined);
  assert.equal(db.has("neu"), false);
});

test("Schraegstrich im Namen ist kein Ordner", async () => {
  const w = await table.createFlow({ id: "neu", name: "sdxl/portrait" });
  assert.equal(w.name, "sdxl_portrait");
});

test("Sperre und Titelbild landen in der Datei, ohne deren Inhalt zu aendern", async () => {
  platte.set("a", { ...platte.get("a"), json: '{"v":7}' }); // anderer Browser
  await table.updateMetaInfo("a", { saveLock: true });
  assert.equal(platte.get("a").saveLock, true);
  assert.equal(platte.get("a").json, '{"v":7}');
});

test("Umbenennen oder Verschieben ohne Erfolg laesst den Eintrag unveraendert", async () => {
  umbenennenOk = false;
  assert.equal(await table.updateName("a", { name: "neu" }), null);
  await table.updateFolder("a", { parentFolderID: "Ordner" });
  assert.deepEqual([db.get("a").name, db.get("a").parentFolderID], ["flow", ""]);
});
