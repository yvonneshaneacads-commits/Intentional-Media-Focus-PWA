import test from "node:test";
import assert from "node:assert/strict";
import { demoState, emptyState, clearedState } from "./defaults.ts";
import { migrateState, parseBackup } from "./migrations.ts";
import { STORAGE_KEY } from "./adapter.ts";

test("the storage key is versioned", () => {
  assert.equal(STORAGE_KEY, "app_state_v1");
});

test("a full backup round-trips through the importer", () => {
  const demo = demoState(new Date(2026, 11, 7, 8, 0, 0));
  const payload = JSON.stringify({ app: "deliberate", exportedAt: new Date().toISOString(), state: demo });
  const wrapped = JSON.parse(payload) as { state: unknown };
  const result = parseBackup(JSON.stringify(wrapped.state));
  assert.equal(result.error, null);
  assert.ok(result.state);
  assert.equal(result.state?.media.length, demo.media.length);
  assert.equal(result.state?.folders.length, demo.folders.length);
  assert.equal(result.state?.blocks.length, demo.blocks.length);
  assert.equal(result.state?.character.name, "Arc");
  assert.ok((result.state?.character.watchLogs.length ?? 0) > 0);
  assert.equal(result.state?.version, 1);
});

test("malformed and future backups are refused with a message", () => {
  assert.match(parseBackup("not json").error ?? "", /valid JSON/);
  const future = migrateState({ version: 99, media: [] });
  assert.equal(future.state, null);
  assert.match(future.error ?? "", /newer version/);
});

test("older partial payloads are normalised instead of crashing", () => {
  const result = migrateState({ version: 1, media: [], settings: {} });
  assert.ok(result.state);
  assert.equal(result.state?.theme.visibleWidgets.length, 6);
  assert.equal(result.state?.character.level, 1);
  assert.equal(result.state?.theme.companionMode, "drawn");
  assert.equal(result.state?.theme.fontFamily, "sans");
  assert.equal(result.state?.theme.fontScale, "default");
  assert.equal(result.state?.theme.customBannerGradient, "theme");
  assert.equal(result.state?.theme.customCompanionDataUrl, null);
  assert.deepEqual(result.state?.session.queue, []);
});

test("clearing keeps identity and theme but drops the vault", () => {
  const demo = demoState();
  const cleared = clearedState(demo);
  assert.equal(cleared.media.length, 0);
  assert.equal(cleared.blocks.length, 0);
  assert.equal(cleared.theme.displayName, demo.theme.displayName);
  assert.equal(cleared.settings.seededDemo, false);
  assert.equal(emptyState().media.length, 0);
  const custom = { ...demoState(), theme: { ...demoState().theme, companionMode: "image" as const, customCompanionDataUrl: "data:image/png;base64,xx" } };
  const migrated = migrateState(custom);
  assert.equal(migrated.state?.theme.companionMode, "image");
  assert.equal(migrated.state?.theme.customCompanionDataUrl, "data:image/png;base64,xx");
});
