# AGENTS.md

プロジェクト横断のコーディングルール集です。

この内容は [CLAUDE.md](CLAUDE.md) と同じものを置いています。片方を直したらもう片方も直してください。

## 案件を始めるとき

利用者から「start.md を読んで」と言われたら、ルートの [start.md](start.md) を開き（`skills/start/SKILL.md` ではない）、
その中の「このファイルを読んだ AI への指示」に従ってください。
最初にすることはそこに書いてあります。ここには写しません。

## 守ること

- Notion と GitHub へ書き込む前に、内容を見せて承認を得る。承認なしで作らない。
- Notion への書き込みは `scripts/notion.mjs` だけで行う。Notion の MCP や Notion AI で直接作らない。名前、見積、子を作る時期の確認が働かないため。
- 推測で値を埋めない。分からない項目は聞く。聞くのは 1 回にまとめる。
- 案件のコードをこのリポジトリに置かない。リポジトリを作ったら、以降はそちらで作業する。
- `NOTION_TOKEN` をログや CI へ出さず、人に渡さない。配るトークンでも売上や契約単価の列を読め、管理者のトークンは給与を含むページへ届く。
- ブランチ保護は設定しない。理由は [rules/git.md](rules/git.md) にある。
- レビューを頼まれたら [rules/review.md](rules/review.md) に従う。Claude Code では `/ccg:inspect` を使う。

## ルール

ファイルの一覧と読む場面は [rules/README.md](rules/README.md) にあります。
常に [rules/general.md](rules/general.md) と [rules/git.md](rules/git.md) を読み、
作業内容に応じて残りを開いてください。
AWS のアーキテクチャを設計、レビュー、実装するときは [aws/AGENTS.md](aws/AGENTS.md) も読んでください。

「推奨」「任意」「例外」と明記した項目以外は必須です。

## このリポジトリ自体を直すとき

- ルールの形式は [rules/_template.md](rules/_template.md) に合わせる。テーマごとに節を作り、その中を強度で分ける。
- 言語やフレームワークに依存しない内容にする。特定のツールは推奨か例として示す。
- 変わりやすい一覧は `rules/` ではなく [reference/](reference/) に置く。
- このリポジトリ全体をプラグイン `ccg` として配る（ルール、`reference/`、`aws/`、`templates/`、コマンドの `skills/`、`scripts/`）。`main` にマージした変更は、自動更新を有効にした人に次の起動から届く。プラグインの版番号（`version`）は書かない。書くと、上げ忘れたときに届かなくなる。
- 手元の変更をプラグインとして試すときは、`claude --plugin-dir <このリポジトリのパス>` で起動する。手元のフォルダを置き場として足さない（`/plugin marketplace add <手元のパス>`）。git に入れていない `.env` まで、トークンごとプラグインのキャッシュへ写る。
- 変更の経緯は PR に書く。変更は PR の一覧とコミットの履歴で追う。
- 見積の種別を変えたら、[reference/estimate-baseline.md](reference/estimate-baseline.md)、Notion のタスク種別の選択肢、`scripts/notion.mjs` の `TASK_TYPE` を同じ日に直す。
- Notion のトークンの区分か、区分ごとにつなぐデータベースを変えたら、[reference/notion-workspace.md](reference/notion-workspace.md)、`scripts/notion-access.mjs` の `ROLE_DATABASES`、Notion の接続を同じ日に直す。
- このリポジトリは `main` だけで運用する。
- 年に 1 回、すべてのルールを見直し、使われていないものは消す。
- `aws/` の必須統制を変えたら、影響、移行方法、既存の例外を確かめ、対応する `aws/templates/` と同じ PR で直す。AWS サービスの仕様や選択肢は、公式資料で確かめてから `aws/reference/` を直す。
- このリポジトリの改訂では Notion のタスクを作らず、PR のタイトルと本文のタスク ID を省く。ルール集の改訂は案件の作業ではなく、変更は PR とコミットの履歴で追える。
