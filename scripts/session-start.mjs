#!/usr/bin/env node
// セッションの始めに、プラグイン ccg のルールの場所を Claude に知らせる。
// hooks/hooks.json の SessionStart から呼ばれ、標準出力がそのまま Claude の文脈に入る。
//
// 案内を出すのは、リポジトリの .claude/settings.json か settings.local.json で
// ccg@ccg を有効にしている案件のリポジトリだけ。個人のリポジトリには出さない。
// automation_template 自身では出さない。直している最中のルールをそのまま読むため。

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PLUGIN_ID = "ccg@ccg";

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

// projectDir が automation_template 自身なら true。
export function isTemplateRepo(projectDir) {
  const manifest = readJson(path.join(projectDir, ".claude-plugin", "plugin.json"));
  return manifest?.name === PLUGIN_ID.split("@")[0];
}

// projectDir の設定で ccg@ccg を有効にしていれば true。
export function isEnabledInProject(projectDir) {
  return ["settings.json", "settings.local.json"].some(
    (name) => readJson(path.join(projectDir, ".claude", name))?.enabledPlugins?.[PLUGIN_ID] === true,
  );
}

export function guidance(pluginRoot) {
  const p = (rel) => path.join(pluginRoot, rel);
  return [
    "# 社内ルール（プラグイン ccg）",
    "",
    "このリポジトリは社内ルールに従う。ルールはプラグイン ccg の中にあり、このリポジトリには写していない。",
    "",
    `- ルールの一覧と読む場面：${p("rules/README.md")}`,
    `- 常に読む：${p("rules/general.md")}、${p("rules/git.md")}`,
    `- 作業内容に応じて、一覧から残りを開く。AWS のアーキテクチャを設計、レビュー、実装するときは ${p("aws/AGENTS.md")} も読む。`,
    `- Notion の構成と見積の基準：${p("reference/")}`,
    "- 「推奨」「任意」「例外」と明記した項目以外は必須。",
    "- このリポジトリの CLAUDE.md に書いた固有のルールは、共通ルールに加えて守る。",
    "- このリポジトリに古い rules/ や reference/ が残っていても、プラグインの方を正とする。",
    "",
  ].join("\n");
}

export function main(env = process.env) {
  const pluginRoot = env.CLAUDE_PLUGIN_ROOT;
  const projectDir = env.CLAUDE_PROJECT_DIR || process.cwd();
  if (!pluginRoot || isTemplateRepo(projectDir) || !isEnabledInProject(projectDir)) return "";
  return guidance(pluginRoot);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  // 案内が出せなくても、セッションの開始は止めない。
  try {
    process.stdout.write(main());
  } catch {
    // 何も出さない
  }
}
