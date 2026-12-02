// クライアントやメンバーの名前を、Notion の登録と照らし合わせる。
// Notion の API を呼ばない計算だけを置き、トークンなしでテストできるようにする（notion-names.test.mjs）。

// 担当者に「me」と書くと、AI を操作している人を指す。
export const ME = "me";

// 「me」を、AI を操作している人の名前に置き換える。NOTION_ME があれば優先し、無ければ git の名前を使う。
// どちらも無ければ null を返す。「me」以外の名前はそのまま返す。
export function resolveMe(name, { envName, gitName }) {
  if (name !== ME) return name;
  return (envName || gitName || "").trim() || null;
}

// 表記の揺れ（全角と半角、空白、会社の種類）をそろえてから比べる。
// 「株式会社〇〇」と「〇〇」、「小宮 和」と「小宮和」を同じ名前として扱う。
const COMPANY_TYPES = /株式会社|有限会社|合同会社|一般社団法人|\(株\)|\(有\)|㈱|㈲/g;
export function normalizeName(name) {
  return String(name).normalize("NFKC").replace(COMPANY_TYPES, "").replace(/\s+/g, "").toLowerCase();
}

// 登録された名前の一覧から、問い合わせた名前に当たるものを探す。
// exact: 表記の揺れをそろえると一致するもの。candidates: 片方がもう片方を含むもの。
export function matchNames(names, query) {
  const q = normalizeName(query);
  if (!q) return { exact: [], candidates: [] };
  const exact = names.filter((n) => normalizeName(n) === q);
  const candidates = names.filter((n) => {
    const name = normalizeName(n);
    return name !== q && name && (name.includes(q) || q.includes(name));
  });
  return { exact, candidates };
}
