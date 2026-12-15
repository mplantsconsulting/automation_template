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

export function summarize(entries, gapMs) {
  const times = entries.map((e) => e.time);
  if (!times.length) return { hours: 0, minutes: 0, days: 0, sessions: 0, first: null, last: null };
  const minutes = activeMinutes(times, gapMs);
  return {
    hours: toHours(minutes),
    minutes: Math.round(minutes),
    days: new Set(times.map(localDate)).size,
    sessions: new Set(entries.map((e) => e.session)).size,
    first: new Date(Math.min(...times)).toISOString(),
    last: new Date(Math.max(...times)).toISOString(),
  };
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
export async function collect(projectsDir, roots) {
  const byBranch = new Map();
  let since = null;
  const needles = roots.map((r) => `"cwd":${JSON.stringify(r)}`.slice(0, -1));
  for (const file of listFiles(projectsDir)) {
    const lines = readline.createInterface({ input: fs.createReadStream(file, "utf8"), crlfDelay: Infinity });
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
      if (since === null || time < since) since = time;
      if (!d.gitBranch) continue;
      if (!byBranch.has(d.gitBranch)) byBranch.set(d.gitBranch, []);
      byBranch.get(d.gitBranch).push({ time, session: d.sessionId || file });
    }
  }
  return { byBranch, since: since === null ? null : new Date(since).toISOString() };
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
  return JSON.parse(out).map((pr) => ({ ...pr, task: taskIdFromBody(pr.body), body: undefined }));
}

function parseArgs(argv) {
  const args = { branch: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i].replace(/^--/, "");
    if (key === "by-task") args.byTask = true;
    else if (key === "branch") args.branch.push(argv[(i += 1)]);
    else args[key] = argv[(i += 1)];
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.task && !args.byTask && !args.branch.length) {
    console.error("使い方: node worklog.mjs (--task <TSK-12> | --by-task | --branch <名前>...) [--gap <分>] [--repo <パス>]");
    process.exit(1);
  }
  const gapMinutes = Number(args.gap ?? DEFAULT_GAP_MINUTES);
  const gapMs = gapMinutes * 60_000;
  const repo = path.resolve(args.repo || process.cwd());
  const roots = repoRoots(repo);
  const configDir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), ".claude");
  const { byBranch, since } = await collect(path.join(configDir, "projects"), roots);
  const common = {
    gapMinutes,
    historySince: since,
    note: "Claude Code を使わなかった時間（打ち合わせ、手作業など）は入らない。historySince より前の会話は残っていない。",
  };

  const of = (branches) => summarize(branches.flatMap((b) => byBranch.get(b) || []), gapMs);

  if (args.branch.length) {
    console.log(JSON.stringify({ ...common, branches: args.branch, ...of(args.branch) }, null, 2));
    return;
  }

  const prs = pullRequests(roots[0]);
  const tasks = new Map();
  for (const pr of prs) {
    if (!pr.task) continue;
    if (!tasks.has(pr.task)) tasks.set(pr.task, { task: pr.task, branches: [], prs: [] });
    const t = tasks.get(pr.task);
    if (!t.branches.includes(pr.headRefName)) t.branches.push(pr.headRefName);
    t.prs.push(pr.url);
  }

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
