#!/usr/bin/env node
// Claude Code の会話履歴から、タスクごとの作業時間を出す。実績工数の候補にする（rules/estimate.md の「実績」）。
// 1 タスク = 1 PR = 1 ブランチなので、PR のブランチで交わした会話の時刻を並べ、間が短ければ作業中として足す。
// 間が --gap 分（既定 30）を超えたら、離席か退勤とみなして数えない。同じ時刻の会話が並んでいても二重に数えない。
// 読むのは時刻、作業フォルダ、ブランチだけで、会話の中身は出さない。
//
//   node scripts/worklog.mjs --task TSK-12        そのタスクの PR のブランチの時間
//   node scripts/worklog.mjs --by-task            PR のあるタスクごとの時間
//   node scripts/worklog.mjs --branch feat/x      ブランチを直接指定する（繰り返せる）
//   共通: [--gap <分>] [--repo <パス>]  --repo を省けば今いるリポジトリと、その worktree

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const DEFAULT_GAP_MINUTES = 30;

// 時刻（ミリ秒）の並びから、間が gapMs 以下の区間だけを足した分数を返す。
export function activeMinutes(times, gapMs = DEFAULT_GAP_MINUTES * 60_000) {
  const sorted = [...new Set(times)].sort((a, b) => a - b);
  let total = 0;
  for (let i = 1; i < sorted.length; i += 1) {
    const gap = sorted[i] - sorted[i - 1];
    if (gap <= gapMs) total += gap;
  }
  return total / 60_000;
}

// 作業フォルダがリポジトリ（か、その中のフォルダ）なら true。
export function isUnder(cwd, roots) {
  if (!cwd) return false;
  return roots.some((root) => cwd === root || cwd.startsWith(root.endsWith("/") ? root : `${root}/`));
}

// PR の本文の 1 行目 `タスク: [TSK-12 名前](URL)` からタスクの番号を取る（rules/git.md の「Pull Request」）。
export function taskIdFromBody(body) {
  const first = String(body || "").split("\n").find((line) => line.trim()) || "";
  const match = first.match(/^タスク[:：]\s*\[([A-Z]+-\d+)/);
  return match ? match[1] : null;
}

// 0.25 時間刻みに丸める。
export function toHours(minutes) {
  return Math.round(minutes / 15) / 4;
}

function localDate(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// 記録の始まり（keptSince）から 1 日以内に最初の会話があれば、それより前の会話が消えている恐れがある。
const TRUNCATION_MARGIN_MS = 24 * 60 * 60_000;

// 記録が無いときは hours を null にする。0 時間と区別し、候補として示さないため。
export function summarize(entries, gapMs, keptSince = null) {
  if (!entries.length) {
    return { recorded: false, hours: null, minutes: null, days: 0, sessions: 0, first: null, last: null, maybeTruncated: false };
  }
  const times = entries.map((e) => e.time).sort((a, b) => a - b);
  const minutes = activeMinutes(times, gapMs);
  const first = times[0];
  return {
    recorded: true,
    hours: toHours(minutes),
    minutes: Math.round(minutes),
    days: new Set(times.map(localDate)).size,
    sessions: new Set(entries.map((e) => e.session)).size,
    first: new Date(first).toISOString(),
    last: new Date(times[times.length - 1]).toISOString(),
    maybeTruncated: keptSince !== null && first - Date.parse(keptSince) < TRUNCATION_MARGIN_MS,
  };
}

// PR をタスクごとにまとめる。本文の 1 行目にタスクの無い PR は外す。
export function groupByTask(prs) {
  const tasks = new Map();
  for (const pr of prs) {
    const task = taskIdFromBody(pr.body);
    if (!task) continue;
    if (!tasks.has(task)) tasks.set(task, { task, branches: [], prs: [] });
    const t = tasks.get(task);
    if (!t.branches.includes(pr.headRefName)) t.branches.push(pr.headRefName);
    t.prs.push(pr.url);
  }
  return tasks;
}

function listFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full));
    else if (entry.name.endsWith(".jsonl")) out.push(full);
  }
  return out;
}

// 会話履歴を読み、リポジトリの中で交わした会話の時刻をブランチごとに集める。
// keptSince は、残っている会話のファイルの更新日時のうち最も古いもの（リポジトリを問わない）。
// Claude Code は更新日時が保存期間を過ぎた会話を消すので、これより後の会話はすべて残っている。
// サブエージェントのファイル（会話のフォルダの下）は親の会話が残る間は古くても残るので、比べない。
// これより前の会話は、ファイルごと消えたものがありうる。
export async function collect(projectsDir, roots) {
  const byBranch = new Map();
  let keptSince = null;
  const needles = roots.map((r) => `"cwd":${JSON.stringify(r)}`.slice(0, -1));
  for (const file of listFiles(projectsDir)) {
    const lines = readline.createInterface({ input: fs.createReadStream(file, "utf8"), crlfDelay: Infinity });
    if (path.dirname(path.dirname(file)) === path.resolve(projectsDir)) {
      const modified = fs.statSync(file).mtimeMs;
      if (keptSince === null || modified < keptSince) keptSince = modified;
    }
    for await (const line of lines) {
      if (!needles.some((n) => line.includes(n))) continue;
      let d;
      try {
        d = JSON.parse(line);
      } catch {
        continue;
      }
      if ((d.type !== "user" && d.type !== "assistant") || !d.timestamp || !isUnder(d.cwd, roots)) continue;
      const time = Date.parse(d.timestamp);
      if (Number.isNaN(time)) continue;
      if (!d.gitBranch) continue;
      if (!byBranch.has(d.gitBranch)) byBranch.set(d.gitBranch, []);
      byBranch.get(d.gitBranch).push({ time, session: d.sessionId || file });
    }
  }
  return { byBranch, keptSince: keptSince === null ? null : new Date(keptSince).toISOString() };
}

function git(args, cwd) {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
}

function repoRoots(repo) {
  const top = git(["rev-parse", "--show-toplevel"], repo);
  const worktrees = git(["worktree", "list", "--porcelain"], top)
    .split("\n")
    .filter((l) => l.startsWith("worktree "))
    .map((l) => l.slice("worktree ".length));
  return [...new Set([top, ...worktrees])];
}

function pullRequests(cwd) {
  const out = execFileSync(
    "gh",
    ["pr", "list", "--state", "all", "--limit", "500", "--json", "number,headRefName,body,url"],
    { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
  );
  return JSON.parse(out);
}

const USAGE = "使い方: node worklog.mjs (--task <TSK-12> | --by-task | --branch <名前>...) [--gap <分>] [--repo <パス>]";

// 引数を読む。値の無いオプション、知らないオプション、正の数でない --gap は、理由を付けて止める。
export function parseArgs(argv) {
  const args = { branch: [], gapMinutes: DEFAULT_GAP_MINUTES };
  const valueOf = (i, name) => {
    const value = argv[i + 1];
    if (value === undefined || value.startsWith("--")) throw new Error(`--${name} に値が無い。${USAGE}`);
    return value;
  };
  for (let i = 0; i < argv.length; i += 1) {
    const name = argv[i].replace(/^--/, "");
    if (name === "by-task") {
      args.byTask = true;
      continue;
    }
    if (!["task", "branch", "gap", "repo"].includes(name)) throw new Error(`知らない引数: ${argv[i]}。${USAGE}`);
    const value = valueOf(i, name);
    i += 1;
    if (name === "branch") args.branch.push(value);
    else if (name === "gap") {
      const minutes = Number(value);
      if (!Number.isFinite(minutes) || minutes <= 0) throw new Error(`--gap は正の分数にする: ${value}`);
      args.gapMinutes = minutes;
    } else args[name] = value;
  }
  if (!args.task && !args.byTask && !args.branch.length) throw new Error(USAGE);
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const { gapMinutes } = args;
  const gapMs = gapMinutes * 60_000;
  const repo = path.resolve(args.repo || process.cwd());
  const roots = repoRoots(repo);
  const configDir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), ".claude");
  const { byBranch, keptSince } = await collect(path.join(configDir, "projects"), roots);
  const common = {
    gapMinutes,
    historyKeptSince: keptSince,
    note:
      "Claude Code を使わなかった時間（打ち合わせ、手作業など）は入らない。" +
      "historyKeptSince より後の会話はすべて残っていて、それより前は保存期間を過ぎて消えたものがある。maybeTruncated が true なら少なく出ている恐れがある。" +
      "recorded が false なら、このブランチの会話が残っていない（別の PC や Codex で作業した、など）。",
  };

  const of = (branches) => summarize(branches.flatMap((b) => byBranch.get(b) || []), gapMs, keptSince);

  if (args.branch.length) {
    console.log(JSON.stringify({ ...common, branches: args.branch, ...of(args.branch) }, null, 2));
    return;
  }

  const tasks = groupByTask(pullRequests(roots[0]));

  if (args.task) {
    const t = tasks.get(args.task);
    if (!t) {
      console.log(JSON.stringify({ ...common, task: args.task, found: false, hours: null }, null, 2));
      return;
    }
    console.log(JSON.stringify({ ...common, found: true, ...t, ...of(t.branches) }, null, 2));
    return;
  }

  const rows = [...tasks.values()].map((t) => ({ ...t, ...of(t.branches) }));
  console.log(JSON.stringify({ ...common, tasks: rows }, null, 2));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
