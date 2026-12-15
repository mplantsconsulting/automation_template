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

// 新しく作るタスクの名前を確かめる。親は「N. 」、子は「N-M. 」で始め、子の N は親の番号にそろえる。
// 親の名前に番号が無い（昔からあるまとめのタスク）ときは、子の番号の形だけを確かめる。
// 問題が無ければ null、あれば理由を返す。
export function checkTaskName(name, parentName) {
  const text = String(name).trim();
  if (parentName === null || parentName === undefined) {
    return /^\d+\. \S/.test(text) ? null : `親タスクの名前は「N. 機能のまとまり」の形にする（例: 1. データ取得）。指定値: ${text}`;
  }
  const child = text.match(/^(\d+)-(\d+)\. \S/);
  if (!child) return `子タスクの名前は「N-M. 具体的な作業」の形にする（例: 1-1. 取得処理を作る）。指定値: ${text}`;
  const parentNumber = String(parentName).trim().match(/^(\d+)\. /);
  if (parentNumber && parentNumber[1] !== child[1]) {
    return `子の番号 ${child[1]}-${child[2]} が、親の番号 ${parentNumber[1]} と合わない。`;
  }
  return null;
}

// 子タスクは、親に着手してから作る（rules/notion.md の「タスク」）。着手前の親なら理由を返す。
const STARTED = ["進行中", "レビュー"];
export function checkChildTiming(parentStatus) {
  return STARTED.includes(parentStatus) ? null : `親が着手されていない（${parentStatus || "ステータスなし"}）。子タスクは親に着手するときに作る。`;
}

// 既存のタスクを別の親の下へ移すときの確認（task-update）。新しく作る子と違い、完了した親の下へも移せる。
// 問題が無ければ null、あれば理由を返す。
const MOVABLE = [...STARTED, "完了"];
export function checkParentChange({ taskId, taskProjectId, taskHasChildren, parent }) {
  if (parent.id === taskId) return "自分自身を親にできない。";
  if (parent.hasParent) return "親にするタスクが、ほかのタスクの子になっている。タスクは親と子の 2 段にする。";
  if (taskHasChildren) return "子のあるタスクは、ほかの親の子にできない。タスクは親と子の 2 段にする。先に子を別の親へ移す。";
  if (parent.projectId !== taskProjectId) return "親と子のプロジェクトが違う。";
  if (!MOVABLE.includes(parent.status)) {
    return `親が着手されていない（${parent.status || "ステータスなし"}）。子の行は、着手した親の下にだけ置く。先に親のステータスを直すか、子を親の本文の箇条書きに戻す。`;
  }
  return null;
}

// Notion の列の名前を、全角と半角、末尾の単位（（h））の違いを無視して探す。
// 削減時間の列は「自動化前月間作業時間（h）」「自動化後月間作業時間（ｈ）」のように表記が揺れていて、
// 名前を決め打ちすると、画面で名前を直したときに書き込めなくなるため。見つからなければ null を返す。
export function findPropertyName(names, base) {
  const key = (name) => String(name).normalize("NFKC").replace(/\s+/g, "").replace(/\(h\)$/i, "");
  return names.find((name) => key(name) === key(base)) || null;
}

// 既存のタスクの見積と実績を直すときの確認（task-update）。見積は親だけ、実績は子のないタスクだけに入れる
// （rules/notion.md の「見積と実績の入れ先」）。isChild は直した後に親があるか。問題が無ければ null、あれば理由を返す。
export function checkUpdateHours({ isChild, hasChildren, estimateHours, actualHours, clearEstimate, clearActual }) {
  if (clearEstimate) {
    if (!isChild) return "親の見積は消さない。直すときは task-estimate を使う。";
    if (estimateHours === null) return "見積が入っていない。";
  } else if (isChild && estimateHours !== null) {
    return "子に見積を残さない。--clear-estimate を付け、値は親の見積と、親の本文の「見積」へ移す。";
  }
  if (clearActual) {
    if (!hasChildren) return "子のないタスクの実績は消さない。実績はそのタスクに入れる。";
    if (actualHours === null) return "実績が入っていない。";
  }
  return null;
}
