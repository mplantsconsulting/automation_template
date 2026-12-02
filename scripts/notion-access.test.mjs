// notion-access.mjs のテスト。Notion の API を呼ばないので、トークンなしで実行できる。
// 実行: node --test scripts/
import assert from "node:assert/strict";
import { test } from "node:test";
import { compareAccess, connectionRoots, parentIdOf, ROLE_DATABASES } from "./notion-access.mjs";

// Notion の検索 API が返す形に合わせた最小の例。ID はハイフン付きとなしが混ざる。
const database = (id, parent) => ({ object: "database", id, parent });
const page = (id, parent) => ({ object: "page", id, parent });
const inWorkspace = { type: "workspace", workspace: true };
const inPage = (id) => ({ type: "page_id", page_id: id });
const inDatabase = (id) => ({ type: "database_id", database_id: id });
const inBlock = (id) => ({ type: "block_id", block_id: id });
const ids = (objects) => objects.map((o) => o.id);

test("ブロックの中のページは、ブロックの親のページまでたどる", () => {
  const blockParents = new Map([["b1", inBlock("b2")], ["b2", inPage("p-1")]]);

  assert.equal(parentIdOf(inBlock("b1"), blockParents), "p1");
});

test("ワークスペース直下と、たどれないブロックは親なしとする", () => {
  assert.equal(parentIdOf(inWorkspace), null);
  assert.equal(parentIdOf(inBlock("unknown")), null);
});

test("ブロックの親がめぐっていても止まる", () => {
  const blockParents = new Map([["b1", inBlock("b2")], ["b2", inBlock("b1")]]);

  assert.equal(parentIdOf(inBlock("b1"), blockParents), null);
});

test("データベースだけにつないだとき、起点はデータベースで、行と行の下のページは起点にならない", () => {
  const objects = [
    database("db-task", inPage("operations")),
    page("row1", inDatabase("dbtask")),
    page("child-of-row", inPage("row1")),
  ];

  assert.deepEqual(ids(connectionRoots(objects)), ["db-task"]);
});

test("上のページにつなぐと、そのページが起点になり、下のデータベースは起点にならない", () => {
  const objects = [page("top", inWorkspace), database("salary", inPage("top"))];

  assert.deepEqual(ids(connectionRoots(objects)), ["top"]);
});

test("決めたデータベースだけにつながっていれば、ずれは無い", () => {
  const objects = [database("db-task", inPage("operations")), page("row1", inDatabase("db-task"))];

  assert.deepEqual(compareAccess(objects, new Map(), ["dbtask"]), { unexpected: [], missing: [] });
});

test("決めていないページにつながっていれば、unexpected に出る", () => {
  const objects = [database("dbtask", inPage("operations")), page("salary-page", inPage("hr"))];

  const { unexpected } = compareAccess(objects, new Map(), ["dbtask"]);

  assert.deepEqual(ids(unexpected), ["salary-page"]);
});

test("決めたデータベースに届いていなければ、missing に出る", () => {
  const objects = [database("dbtask", inPage("operations"))];

  const { missing } = compareAccess(objects, new Map(), ["dbtask", "dbmember"]);

  assert.deepEqual(missing, ["dbmember"]);
});

test("どの区分も、/start が使うクライアントとメンバーにつなぐ", () => {
  for (const databases of Object.values(ROLE_DATABASES)) {
    assert.ok(databases.includes("client") && databases.includes("member"));
  }
});
