// リポジトリの判定。番号を省いたコマンドが、今いるリポジトリから Notion のプロジェクトを引くために使う。
// Notion の API を呼ばないので、notion-repo.test.mjs でトークンなしに確かめられる。

// git remote の URL から GitHub の owner/name を取り出す。GitHub でなければ null。
// 例: https://github.com/o/n.git、git@github.com:o/n.git、ssh://git@github.com/o/n
export function parseGitHubRemote(url) {
  const match = String(url || "")
    .trim()
    .match(/^(?:https?:\/\/(?:[^@/]+@)?github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([^/]+)\/([^/]+?)(?:\.git)?\/?$/);
  return match ? `${match[1]}/${match[2]}` : null;
}
