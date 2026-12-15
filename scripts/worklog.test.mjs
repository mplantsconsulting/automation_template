import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { activeMinutes, collect, isUnder, summarize, taskIdFromBody, toHours } from "./worklog.mjs";

const MIN = 60_000;
const at = (m) => Date.UTC(2026, 11, 1, 0, 0) + m * MIN;

test("間が閾値以下なら足し、超えたら数えない", () => {
  assert.equal(activeMinutes([at(0), at(10), at(25)], 30 * MIN), 25);
  assert.equal(activeMinutes([at(0), at(10), at(200), at(215)], 30 * MIN), 25);
  assert.equal(activeMinutes([at(0), at(30)], 30 * MIN), 30);
  assert.equal(activeMinutes([at(0), at(31)], 30 * MIN), 0);
});

test("同じ時刻と順不同は二重に数えない", () => {
  assert.equal(activeMinutes([at(20), at(0), at(10), at(10)], 30 * MIN), 20);
  assert.equal(activeMinutes([], 30 * MIN), 0);
  assert.equal(activeMinutes([at(5)], 30 * MIN), 0);
});

test("別の会話が同じ時間に重なっても足し算しない", () => {
  const a = [at(0), at(10), at(20)];
  const b = [at(5), at(15)];
  assert.equal(activeMinutes([...a, ...b], 30 * MIN), 20);
});

test("リポジトリの中のフォルダだけを拾う", () => {
  assert.ok(isUnder("/w/repo", ["/w/repo"]));
  assert.ok(isUnder("/w/repo/src", ["/w/repo"]));
  assert.ok(!isUnder("/w/repo-other", ["/w/repo"]));
  assert.ok(!isUnder(undefined, ["/w/repo"]));
  assert.ok(isUnder("/w/wt/x", ["/w/repo", "/w/wt"]));
});

test("PR の本文の 1 行目からタスクの番号を取る", () => {
  assert.equal(taskIdFromBody("タスク: [TSK-12 1-2. 取込](https://x)\n親タスク: [TSK-3 1. 基盤](https://y)"), "TSK-12");
  assert.equal(taskIdFromBody("\nタスク：[TSK-7 名前](u)"), "TSK-7");
  assert.equal(taskIdFromBody("## 概要\nタスク: [TSK-1 x](u)"), null);
  assert.equal(taskIdFromBody(""), null);
  assert.equal(taskIdFromBody(undefined), null);
});

test("0.25 時間刻みに丸める", () => {
  assert.equal(toHours(0), 0);
  assert.equal(toHours(25), 0.5);
  assert.equal(toHours(100), 1.75);
});

test("summarize は日数と会話の数も返す", () => {
  const entries = [
    { time: at(0), session: "a" },
    { time: at(20), session: "b" },
    { time: at(24 * 60), session: "a" },
  ];
  const s = summarize(entries, 30 * MIN);
  assert.equal(s.minutes, 20);
  assert.equal(s.sessions, 2);
  assert.equal(s.days, 2);
  assert.deepEqual(summarize([], 30 * MIN).hours, 0);
});

test("collect はリポジトリの中の会話だけをブランチごとに集め、中身を読まない", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "worklog-"));
  const sub = path.join(dir, "-w-repo", "s1", "subagents");
  fs.mkdirSync(sub, { recursive: true });
  const line = (o) => JSON.stringify(o) + "\n";
  fs.writeFileSync(
    path.join(dir, "-w-repo", "s1.jsonl"),
    line({ type: "user", timestamp: "2026-12-01T00:00:00Z", cwd: "/w/repo", gitBranch: "feat/a", sessionId: "s1" }) +
      line({ type: "assistant", timestamp: "2026-12-01T00:10:00Z", cwd: "/w/repo/src", gitBranch: "feat/a", sessionId: "s1" }) +
      line({ type: "summary", timestamp: "2026-12-01T00:20:00Z", cwd: "/w/repo", gitBranch: "feat/a" }) +
      line({ type: "user", timestamp: "2026-11-30T00:00:00Z", cwd: "/w/repo", gitBranch: "dev", sessionId: "s1" }) +
      line({ type: "user", timestamp: "2026-12-01T00:05:00Z", cwd: "/w/repo-other", gitBranch: "feat/a", sessionId: "s9" }) +
      "壊れた行\n",
  );
  fs.writeFileSync(
    path.join(sub, "agent-1.jsonl"),
    line({ type: "assistant", timestamp: "2026-12-01T00:15:00Z", cwd: "/w/repo", gitBranch: "feat/a", sessionId: "s1" }),
  );
  const { byBranch, since } = await collect(dir, ["/w/repo"]);
  assert.equal(byBranch.get("feat/a").length, 3);
  assert.equal(byBranch.get("dev").length, 1);
  assert.equal(since, "2026-11-30T00:00:00.000Z");
  assert.equal(summarize(byBranch.get("feat/a"), 30 * MIN).minutes, 15);
  fs.rmSync(dir, { recursive: true, force: true });
});
