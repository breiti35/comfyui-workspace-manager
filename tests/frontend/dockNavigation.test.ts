/**
 * Docked bar <-> library window: targeted jumps, docking and undocking.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  areaToDock,
  dockAreaFor,
  jumpArea,
  windowTargetFor,
} from "../../ui/src/library/dockNavigation.ts";
import { COMPACT_SECTIONS } from "../../ui/src/library/compact/compactState.ts";

const ALL = COMPACT_SECTIONS;

test("a targeted jump picks the matching dock area", () => {
  assert.equal(jumpArea("modelList", ALL), "models");
  assert.equal(jumpArea("promptLibrary", ALL), "prompts");
  assert.equal(jumpArea("recentFlows", ALL), "workflows");
  assert.equal(jumpArea("gallery", ALL), "gallery");
  assert.equal(jumpArea("downloads", ALL), "downloads");
  assert.equal(jumpArea("settings", ALL), "settings");
});

test("no dock area or area switched off: temporary window", () => {
  assert.equal(dockAreaFor("installModels"), null);
  assert.equal(jumpArea("installModels", ALL), null);
  assert.equal(jumpArea("gallery", ["live", "models"]), null);
  assert.equal(jumpArea("settings", ["models"]), null);
});

test("undocking and docking again stays in the same area", () => {
  for (const area of ALL) {
    const { section } = windowTargetFor(area);
    assert.equal(areaToDock(section, ALL, area), area);
  }
  assert.deepEqual(windowTargetFor("live"), {
    section: "gallery",
    key: "preview",
  });
});

test("docking the window stays in its section", () => {
  assert.equal(areaToDock("gallery", ALL, null), "gallery");
  assert.equal(areaToDock("installModels", ALL, null), "models");
  // moved on since undocking: the window section counts
  assert.equal(areaToDock("promptLibrary", ALL, "live"), "prompts");
  // switched off: keep the bar's last area
  assert.equal(areaToDock("gallery", ["models"], null), null);
});
