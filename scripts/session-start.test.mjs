// session-start.mjs のテスト。一時フォルダに設定を置いて確かめる。
// 実行: node --test scripts/
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { PLUGIN_ID, main } from "./session-start.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function project(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ccg-"));
  for (const [rel, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), typeof content === "string" ? content : JSON.stringify(content));
  }
  return dir;
}

const enabled = { enabledPlugins: { [PLUGIN_ID]: true } };

test("ccg を有効にした案件のリポジトリでは、プラグインのルールの場所を示す", () => {
  const out = main({ CLAUDE_PLUGIN_ROOT: "/plugin", CLAUDE_PROJECT_DIR: project({ ".claude/settings.json": enabled }) });
  assert.match(out, /\/plugin\/rules\/general\.md/);
  assert.match(out, /\/plugin\/rules\/git\.md/);
  assert.match(out, /\/plugin\/rules\/README\.md/);
});

test("settings.local.json で有効にしていても示す", () => {
  const out = main({ CLAUDE_PLUGIN_ROOT: "/plugin", CLAUDE_PROJECT_DIR: project({ ".claude/settings.local.json": enabled }) });
  assert.notEqual(out, "");
});

test("ccg を有効にしていないリポジトリでは何も出さない", () => {
  for (const files of [{}, { ".claude/settings.json": { enabledPlugins: { [PLUGIN_ID]: false } } }, { ".claude/settings.json": "{壊れた JSON" }]) {
    assert.equal(main({ CLAUDE_PLUGIN_ROOT: "/plugin", CLAUDE_PROJECT_DIR: project(files) }), "");
  }
});

test("automation_template 自身では何も出さない", () => {
  const dir = project({ ".claude/settings.json": enabled, ".claude-plugin/plugin.json": { name: "ccg" } });
  assert.equal(main({ CLAUDE_PLUGIN_ROOT: "/plugin", CLAUDE_PROJECT_DIR: dir }), "");
});

test("案内は SessionStart の上限の 1 万文字に収まる", () => {
  const out = main({ CLAUDE_PLUGIN_ROOT: "/" + "a".repeat(200), CLAUDE_PROJECT_DIR: project({ ".claude/settings.json": enabled }) });
  assert.ok(out.length < 10000);
});

test("PLUGIN_ID は plugin.json と marketplace.json の名前と合う", () => {
  const plugin = JSON.parse(fs.readFileSync(path.join(ROOT, ".claude-plugin/plugin.json"), "utf8"));
  const market = JSON.parse(fs.readFileSync(path.join(ROOT, ".claude-plugin/marketplace.json"), "utf8"));
  assert.equal(PLUGIN_ID, `${plugin.name}@${market.name}`);
});

test("案件に写す templates/claude-settings.json は、このプラグインを有効にする", () => {
  const settings = JSON.parse(fs.readFileSync(path.join(ROOT, "templates/claude-settings.json"), "utf8"));
  const market = JSON.parse(fs.readFileSync(path.join(ROOT, ".claude-plugin/marketplace.json"), "utf8"));
  assert.equal(settings.enabledPlugins[PLUGIN_ID], true);
  assert.ok(settings.extraKnownMarketplaces[market.name], "置き場の名前が marketplace.json と合わない");
});
