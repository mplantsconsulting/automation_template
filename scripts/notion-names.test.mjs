// notion-names.mjs のテスト。Notion の API を呼ばないので、トークンなしで実行できる。
// 実行: node --test scripts/
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkChildTiming, checkParentChange, checkTaskName, checkUpdateHours, findPropertyName, matchNames, normalizeName, resolveMe } from "./notion-names.mjs";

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

test("親の名前が N. で始まれば通す", () => {
  assert.equal(checkTaskName("1. データ取得", null), null);
});

test("番号の無い親の名前は止める", () => {
  assert.match(checkTaskName("【親】データ移行", null), /N\. 機能のまとまり/);
});

test("子の名前が親の番号にそろっていれば通す", () => {
  assert.equal(checkTaskName("2-3. 取得処理を作る", "2. データ取得"), null);
});

test("子の番号が親と違えば止める", () => {
  assert.match(checkTaskName("3-1. 取得処理を作る", "2. データ取得"), /合わない/);
});

test("子の名前に N-M. が無ければ止める", () => {
  assert.match(checkTaskName("取得処理を作る", "2. データ取得"), /N-M\. 具体的な作業/);
});

test("番号の無い昔の親の下では、子の番号の形だけを確かめる", () => {
  assert.equal(checkTaskName("8-1. 手順書を直す", "見守り_システム開発"), null);
});

test("親が進行中かレビューなら子を作ってよい", () => {
  assert.equal(checkChildTiming("進行中"), null);
  assert.equal(checkChildTiming("レビュー"), null);
});

test("親が未着手なら子を作らせない", () => {
  assert.match(checkChildTiming("未着手"), /着手されていない/);
});

test("全角と半角の単位の違いを無視して列を探す", () => {
  const names = ["自動化前月間作業時間（h）", "自動化後月間作業時間（ｈ）", "削減時間"];

  assert.equal(findPropertyName(names, "自動化前月間作業時間"), "自動化前月間作業時間（h）");
  assert.equal(findPropertyName(names, "自動化後月間作業時間"), "自動化後月間作業時間（ｈ）");
});

test("同じ名前の列が無ければ null を返し、似た名前の列に当てない", () => {
  assert.equal(findPropertyName(["自動化前月間作業時間（h）"], "月間作業時間"), null);
});

const move = (parent, task = {}) =>
  checkParentChange({
    taskId: "t",
    taskProjectId: "p",
    taskHasChildren: false,
    ...task,
    parent: { id: "a", hasParent: false, projectId: "p", status: "進行中", ...parent },
  });

test("着手した親か完了した親の下へは、既存のタスクを移せる", () => {
  assert.equal(move({}), null);
  assert.equal(move({ status: "レビュー" }), null);
  assert.equal(move({ status: "完了" }), null);
});

test("着手していない親の下へは移さない", () => {
  assert.match(move({ status: "未着手" }), /着手されていない/);
  assert.match(move({ status: null }), /ステータスなし/);
});

test("3 段になる移し方は止める", () => {
  assert.match(move({ hasParent: true }), /2 段/);
  assert.match(move({}, { taskHasChildren: true }), /2 段/);
});

test("自分自身や、別のプロジェクトの親の下へは移さない", () => {
  assert.match(move({ id: "t" }), /自分自身/);
  assert.match(move({ projectId: "q" }), /プロジェクトが違う/);
});

const hours = (input) =>
  checkUpdateHours({
    isChild: true,
    hasChildren: false,
    estimateHours: null,
    actualHours: null,
    clearEstimate: false,
    clearActual: false,
    ...input,
  });

test("見積の無い子と、見積を消す子は通す", () => {
  assert.equal(hours({}), null);
  assert.equal(hours({ estimateHours: 2, clearEstimate: true }), null);
});

test("子に見積を残す直し方は止める", () => {
  assert.match(hours({ estimateHours: 2 }), /子に見積を残さない/);
});

test("親の見積は消さない", () => {
  assert.match(hours({ isChild: false, estimateHours: 8, clearEstimate: true }), /親の見積は消さない/);
});

test("入っていない見積と実績は消せない", () => {
  assert.match(hours({ clearEstimate: true }), /見積が入っていない/);
  assert.match(hours({ isChild: false, hasChildren: true, clearActual: true }), /実績が入っていない/);
});

test("子のある親の実績は消せ、子のないタスクの実績は消さない", () => {
  assert.equal(hours({ isChild: false, hasChildren: true, actualHours: 2, clearActual: true }), null);
  assert.match(hours({ actualHours: 2, clearActual: true }), /子のないタスクの実績は消さない/);
});
