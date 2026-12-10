---
description: Notion のタスクを実装して PR を作り、タスクへ紐付ける
argument-hint: [TSK-000 | タスク URL]
allowed-tools: Read, Glob, Grep, Edit, Write, Bash, Bash(node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs:*)
---

`rules/`、`reference/`、`templates/`、`aws/` は、作業中のリポジトリではなく、このプラグインの `${CLAUDE_PLUGIN_ROOT}` の下にある。この手順のリンク先もそこから開く。Claude Code 以外でこのファイルを開いた場合は、`${CLAUDE_PLUGIN_ROOT}` を automation_template の場所と、`$0`、`$1` を 1 番目、2 番目の引数と読み替える。引数が無いときは「番号を省いたとき」に従う。

`notion.mjs` は、この手順に書いたとおり `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs <コマンド>` の形で、1 回に 1 つずつ呼ぶ。`cd` で移ってから相対パスで呼んだり、`&&` や `;` でほかのコマンドとつないだりすると、許可の設定に当たらず、利用者に毎回確認が出る。

タスク `$0` を実装し、PR を作ってタスクへ紐付ける。

ルールは [rules/git.md](../../rules/git.md) の「ブランチ」「コミット」「Pull Request」に従う。

## 番号を省いたとき

番号を付けずに呼ばれたときは、次のとおりタスクを決め、以下の `$0` をその番号と読み替える。

1. `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs repo-get` で、今いるリポジトリに紐付いたプロジェクトを読む。`projects` のうち完了していないものが 1 件ならそれを使う。0 件か複数なら、候補を示してプロジェクトを聞く。
2. `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs project-get <PJ-000>` の `tasks` から、子タスク（`parent` があるもの）で、ステータスが `進行中` か `未着手`、担当者（`assignees`）が `me` の人か空のものを選ぶ。`進行中` を先に、それぞれ名前の番号順に並べ、先頭を候補にする。候補が無ければ、`/ccg:split` で子タスクを作るよう伝えて止める。
3. 候補と、続く 2〜3 件を 1 つのメッセージで示し、候補に着手してよいかを聞く。答えを得てから手順 1 へ進む。番号を指定されたときと違い、ここが最初の書き込みの前の確認になる。

## 手順

1. `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs task-get $0` でタスクを取得する。タスク名、説明、親タスク、対象リポジトリを確認する。
2. 対象リポジトリが今いるリポジトリと違う場合は、その場で止めて利用者に伝える。
3. `dev` の最新から作業ブランチを切る。名前は `type/短い説明` とし、`type` はコミットと同じ語彙から選ぶ。`dev` がないリポジトリでは `main` から切る。
4. タスクのステータスを進行中にし、担当者を確かめる。手順 1 の `assignees` が空なら、自分（`me`）を担当者にする。ほかの人が担当者なら、着手してよいかを利用者に聞き、担当者を入れ替えるかも確かめる。

   ```bash
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs task-status $0 --status 進行中
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs task-assign $0 --assignee me      # 担当者が空のとき
   ```

5. 実装する。次を守る。

   - タスクの範囲だけを変更する。ついでの修正を混ぜない。
   - 公開関数、分岐、エラー経路にテストを書く。バグ修正では、修正前に落ちる再現テストを先に書く。
   - PR の差分が 10 ファイルか 500 行を超えそうなら、そこで止めて利用者にタスク分割を提案する。

6. Lint、型、テスト、ビルドを通す。出力を絞らず、落ちたら全文を読む。
7. `type: 要約` の形式でコミットする。本文には変更理由を書く。
8. PR を作る。タイトルと本文は [rules/git.md](../../rules/git.md) の「Pull Request」と `.github/PULL_REQUEST_TEMPLATE.md` に従う（無ければ `${CLAUDE_PLUGIN_ROOT}/templates/PULL_REQUEST_TEMPLATE.md` をコピーする）。本文のタスクと親タスクのリンクは手順 1 の結果から、概要の「何段のうち何段目」は親タスクの「進め方」から取る。セルフチェックは確かめてから印を付ける。

9. タスクへ PR を紐付け、ステータスをレビューにする。

   ```bash
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs task-link-pr $0 --url <PR の URL> --title "<PR のタイトル>"
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs task-status $0 --status レビュー
   ```

10. 親タスクの本文を直す。「子タスク」の該当行に PR を添え、「現在地」を今日の日付で書き換える。子の範囲を変えた場合は「進め方」も直す（[rules/notion.md](../../rules/notion.md) の「親タスク」）。今の本文は `body-get` で読み、節ごとに `body-section` で差し替える。本文全体を `body-set` で書き直すと、ページメンションが消える。
11. CI の結果を確認し、PR の URL とタスクの状態を報告する。

## 注意

- **マージはしない。** マージは利用者が判断する。
- 完了にするのはマージの後で、`/ccg:done $0` で行う。実績工数は利用者に聞いて入れる。
- Issue/PR データベースへの相互リレーションは、GitHub からの同期後に付く。`task-link-pr` が `relationLinked: false` を返しても、本文へのリンクは付いている。
- 実装できない理由が見つかった場合は、ブランチを作る前に止めて報告する。
