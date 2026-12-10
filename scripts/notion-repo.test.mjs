// notion-repo.mjs のテスト。Notion の API を呼ばないので、トークンなしで実行できる。
// 実行: node --test scripts/
import assert from "node:assert/strict";
import { test } from "node:test";
import { parseGitHubRemote } from "./notion-repo.mjs";

test("HTTPS の URL から owner/name を取り出す", () => {
  assert.equal(parseGitHubRemote("https://github.com/mplantsconsulting/komiya-experiment.git"), "mplantsconsulting/komiya-experiment");
  assert.equal(parseGitHubRemote("https://github.com/mplantsconsulting/komiya-experiment"), "mplantsconsulting/komiya-experiment");
  assert.equal(parseGitHubRemote("https://token@github.com/o/n.git\n"), "o/n");
});

test("SSH の URL から owner/name を取り出す", () => {
  assert.equal(parseGitHubRemote("git@github.com:o/n.git"), "o/n");
  assert.equal(parseGitHubRemote("ssh://git@github.com/o/n"), "o/n");
});

test("名前に . を含むリポジトリも取り出す", () => {
  assert.equal(parseGitHubRemote("https://github.com/o/my.repo.git"), "o/my.repo");
});

test("GitHub でない URL と空は null を返す", () => {
  assert.equal(parseGitHubRemote("https://gitlab.com/o/n.git"), null);
  assert.equal(parseGitHubRemote(""), null);
  assert.equal(parseGitHubRemote(undefined), null);
});
