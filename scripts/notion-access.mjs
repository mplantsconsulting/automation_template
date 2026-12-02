// トークンが届く範囲を、区分ごとに決めたデータベースと比べる。
// Notion の API を呼ばない計算だけを置き、トークンなしでテストできるようにする（notion-access.test.mjs）。

// 区分ごとにつなぐデータベース。キーは notion.mjs の DB のキー。
// reference/notion-workspace.md の「API のインテグレーション」と同じ日に直す。
// 今はどの区分も同じ範囲。区分を分けておくのは、辞めた人の区分のトークンだけを作り直すため。
const TOOL_DATABASES = ["project", "task", "repo", "issue", "client", "member"];
export const ROLE_DATABASES = {
  leader: TOOL_DATABASES,
  staff: TOOL_DATABASES,
  intern: TOOL_DATABASES,
};

export const normalizeId = (id) => String(id).replace(/-/g, "");

// 親をたどって、ページかデータベースの ID を返す。ブロックの中に置かれたページは、ブロックの親まで上がる。
// ワークスペース直下や、たどれない親は null を返す。
export function parentIdOf(parent, blockParents = new Map()) {
  let current = parent;
  const seen = new Set();
  while (current?.type === "block_id") {
    const id = normalizeId(current.block_id);
    if (seen.has(id)) return null;
    seen.add(id);
    current = blockParents.get(id);
  }
  if (current?.type === "page_id") return normalizeId(current.page_id);
  if (current?.type === "database_id") return normalizeId(current.database_id);
  return null;
}

// 届くページとデータベースのうち、親が届く範囲に無いものを返す。
// インテグレーションをつないだ場所（起点）にあたる。つないだ場所の下は、親が届くので起点にならない。
export function connectionRoots(objects, blockParents = new Map()) {
  const reachable = new Set(objects.map((o) => normalizeId(o.id)));
  return objects.filter((o) => {
    const parentId = parentIdOf(o.parent, blockParents);
    return !parentId || !reachable.has(parentId);
  });
}

// 起点と届く範囲を、区分に決めたデータベースと比べる。
// unexpected: 決めていない場所につながっている。missing: 決めたデータベースに届いていない。
export function compareAccess(objects, blockParents, allowedIds) {
  const allowed = new Set(allowedIds.map(normalizeId));
  const reachable = new Set(objects.map((o) => normalizeId(o.id)));
  return {
    unexpected: connectionRoots(objects, blockParents).filter((o) => !allowed.has(normalizeId(o.id))),
    missing: allowedIds.filter((id) => !reachable.has(normalizeId(id))),
  };
}
