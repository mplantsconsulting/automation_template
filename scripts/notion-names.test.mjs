// notion-names.mjs のテスト。Notion の API を呼ばないので、トークンなしで実行できる。
// 実行: node --test scripts/
import assert from "node:assert/strict";
import { test } from "node:test";
import { matchNames, normalizeName, resolveMe } from "./notion-names.mjs";

test("me は、NOTION_ME があればその名前にする", () => {
  assert.equal(resolveMe("me", { envName: "山田太郎", gitName: "yamada" }), "山田太郎");
});

test("me は、NOTION_ME が無ければ git の名前にする", () => {
  assert.equal(resolveMe("me", { envName: undefined, gitName: "小宮和\n" }), "小宮和");
});

test("me の名前がどこにも無ければ null を返す", () => {
  assert.equal(resolveMe("me", { envName: "", gitName: "" }), null);
});

test("me 以外の名前はそのまま返す", () => {
  assert.equal(resolveMe("佐藤花子", { envName: "山田太郎", gitName: "" }), "佐藤花子");
});

test("会社の種類、空白、全角と半角の違いをそろえる", () => {
  assert.equal(normalizeName("株式会社 ＡＢＣ商事"), normalizeName("abc商事"));
  assert.equal(normalizeName("小宮 和"), normalizeName("小宮和"));
});

test("表記の揺れをそろえて一致するものは exact に入れる", () => {
  const result = matchNames(["株式会社ABC商事", "ABC物流"], "ABC商事");

  assert.deepEqual(result, { exact: ["株式会社ABC商事"], candidates: [] });
});

test("一部だけ一致するものは candidates に入れる", () => {
  const result = matchNames(["ABC商事", "ABC物流", "XYZ"], "ABC");

  assert.deepEqual(result, { exact: [], candidates: ["ABC商事", "ABC物流"] });
});

test("どれにも当たらなければ、どちらも空にする", () => {
  assert.deepEqual(matchNames(["ABC商事"], "見守り"), { exact: [], candidates: [] });
});

test("空の名前で問い合わせたら、何にも当てない", () => {
  assert.deepEqual(matchNames(["ABC商事"], " "), { exact: [], candidates: [] });
});
