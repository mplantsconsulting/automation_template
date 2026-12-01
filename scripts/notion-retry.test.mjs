// notion-retry.mjs のテスト。Notion の API を呼ばないので、トークンなしで実行できる。
// 実行: node --test scripts/
import assert from "node:assert/strict";
import { test } from "node:test";
import { isRetryable, retryDelayMs } from "./notion-retry.mjs";

test("回数の上限（429）は、書き込みでもやり直す", () => {
  assert.equal(isRetryable(429, "POST"), true);
  assert.equal(isRetryable(429, "PATCH"), true);
});

test("サーバーの一時的な失敗は、読むだけの GET に限ってやり直す", () => {
  assert.equal(isRetryable(503, "GET"), true);
  assert.equal(isRetryable(503, "PATCH"), false);
});

test("入力の誤りや権限の不足は、やり直さない", () => {
  assert.equal(isRetryable(400, "GET"), false);
  assert.equal(isRetryable(404, "GET"), false);
});

test("Retry-After があれば、その秒数だけ待つ", () => {
  assert.equal(retryDelayMs("2", 1), 2000);
});

test("Retry-After が無ければ、1 秒、2 秒、4 秒と延ばす", () => {
  assert.deepEqual([1, 2, 3].map((attempt) => retryDelayMs(null, attempt)), [1000, 2000, 4000]);
});

test("長すぎる待ちは 30 秒で切る", () => {
  assert.equal(retryDelayMs("600", 1), 30000);
});
