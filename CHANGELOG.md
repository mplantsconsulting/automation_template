# CHANGELOG

ルールの追加・変更・削除を記録します。新しいものを上に書きます。

形式: `- YYYY-MM-DD 種別 対象ファイル: 内容`
種別は `追加` / `変更` / `削除` のいずれか。
内容は 1 文で書き、PR 1 本につき 1 行にする。細かい経緯は PR に書く。

## 2026-12

- 2026-12-01 追加 rules/notion.md, reference/notion-workspace.md, scripts/, start.md, README.md, .claude/commands/repo-setup.md, CLAUDE.md, AGENTS.md: Notion のトークンをリーダー用、社員用、インターン用に分けて届くデータベースを絞り、access-check で確かめ、混んでいるときは待ってやり直すようにした（#12）

## 2026-11

- 2026-11-27 追加 .claude/commands/, scripts/, start.md, README.md, rules/git.md, CLAUDE.md, AGENTS.md: リポジトリを作る /repo-setup、タスクを閉じる /task-close、プロジェクトを完了にする /project-close を足し、本文の節だけを差し替えられるようにした（#11）
- 2026-11-26 追加 rules/client.md, rules/README.md, templates/CLAUDE_template.md: 先方に質問や資料を求める前に 1 件ずつ振り分け、先方にしか決められないものだけを送る（#10）
- 2026-11-26 追加 rules/review.md, rules/README.md, .claude/commands/rule-review.md, rules/git.md, README.md, CLAUDE.md, AGENTS.md, templates/: レビューの観点、指摘の書き方、見た範囲の表を決めて /rule-review を足し、ルール一覧を rules/README.md へ移した（#9）
- 2026-11-26 変更 .claude/commands/, start.md, README.md, rules/estimate.md: プロジェクト作成から親タスクの見積までを、テーマごとの 4 往復で進めるようにした（#8）
- 2026-11-26 追加 rules/, reference/, .claude/commands/notion-project.md, scripts/notion.mjs, start.md: プロジェクトを作るときに削減時間を見積もり、完了後に先方の回答で置き換える（#7）
- 2026-11-26 変更 aws/, reference/estimate-baseline.md, CHANGELOG.md: インフラ見積のレベルとブロックを aws/reference へ移し、aws/ の例外の書き方をそろえた（#6）
- 2026-11-26 変更 start.md: 各手順を利用者がすることとコマンドだけにした（#5）
- 2026-11-26 追加 rules/estimate.md: 見積と実績の決まりを rules/notion.md から分けた（#4）
- 2026-11-26 変更 rules/notion.md, reference/estimate-baseline.md: 見積の決まりをルールの 1 か所にまとめた（#3）
- 2026-11-26 追加 rules/notion.md, reference/estimate-baseline.md, scripts/notion.mjs: 見積を親タスクで作る仕組みと、24 種別の基準を定めた（#2）
- 2026-11-13 追加 aws/: AWS のアーキテクチャ設計標準を追加した

## 2026-10

- 2026-10-30 変更 rules/git.md, templates/PULL_REQUEST_TEMPLATE.md: 残る制約に、ルールから外れた点の弁明（PR やファイルの行数が目安を超えた理由など）を書かない。セルフチェックの 300 行の項目から「しない理由を書いた」を外した
- 2026-10-20 変更 rules/git.md: コミットのルールを足した。要約と本文は日本語（種別だけ英語）、ステージするファイルの名指し、コミット前の Lint・型・テストを必須に、別の作業がある作業ツリーでの `git worktree` と AI のコミットへの `Co-Authored-By` を推奨に
- 2026-10-15 追加 rules/infra.md, README.md, templates/PULL_REQUEST_TEMPLATE.md: クラウドの構成をコードで書くときのルールを新設。構成管理、データを持つリソース、権限とネットワーク、テスト、デプロイ。PR のセルフチェックにインフラの項目を足した
- 2026-10-15 変更 rules/git.md: PR の差分の行数にロックファイルと自動生成ファイルを数えない
- 2026-10-02 変更 rules/git.md, templates/PULL_REQUEST_TEMPLATE.md, .claude/commands/task-pr.md: レビューのポイントは、何をするところかを先に普通の言葉で書き、コード上の名前は括弧で添える
- 2026-10-02 変更 rules/git.md, templates/PULL_REQUEST_TEMPLATE.md, .claude/commands/task-pr.md: 節の名前「特に見てほしいところ」を「レビューのポイント」に変えた
- 2026-10-02 変更 rules/git.md, templates/PULL_REQUEST_TEMPLATE.md, .claude/commands/task-pr.md: PR の概要に、プロジェクト全体で何を進めているかと、この PR がその中のどの段階かを書く。全体の流れの節は作らず、位置は概要の数文で示す
- 2026-10-01 変更 rules/git.md, templates/PULL_REQUEST_TEMPLATE.md, .claude/commands/task-pr.md, scripts/notion.mjs: 親タスクがあれば PR 本文の 2 行目に親タスクへのリンクを置く。task-get が親タスクを返すようにした
- 2026-10-01 変更 rules/git.md, templates/PULL_REQUEST_TEMPLATE.md, .claude/commands/task-pr.md, start.md: PR 本文の構成を変更。最初の見出しを「目的」から「概要」に変え、「設計上の判断」を「特に見てほしいところ」にまとめた。「確認方法と結果」と「全体の流れ」の節は作らない。本文を短く書く（1 項目 1〜2 文、太字は数か所まで）を推奨に足した

## 2026-09

- 2026-09-29 追加 rules/notion.md, .claude/commands/notion-tasks.md, .claude/commands/task-pr.md: 親タスクの役割を明記。親はまとまりの入口とし、本文に目的・進め方・子タスク・現在地・決定事項と未決事項を置く。子の範囲や状態が変わったら同じ日に親を直す。2 つのコマンドに親の本文を作る・直す手順を足した
- 2026-09-15 変更 rules/ 全体: 書式を統一。テーマごとに節を作り、その中を必須・推奨・任意で分ける形に揃えた。general.md の入れ子の向きを他と合わせ、4 ファイルで省かれていた「必須」の見出しを明示
- 2026-09-15 変更 README.md, CLAUDE.md, AGENTS.md, start.md: 入口を一本化。ルール一覧の正を README、手順と AI への指示の正を start.md に決め、CLAUDE.md と AGENTS.md はリンクだけの短い案内にした。3 か所にあったルール一覧表と最初の 1 文を 1 か所へ集約
- 2026-09-15 追加 reference/notion-workspace.md: 変わりやすい一覧を rules から分離。データベース名、列、選択肢、既知の癖を移した
- 2026-09-15 変更 rules/git.md: PR の差分の上限を明記。「300 行」がファイルと差分の両方を指していたため、呼び分けを全ファイルで統一
- 2026-09-15 追加 start.md: 案件資料からプロジェクト、リポジトリ、タスク、最初の PR までの手順をまとめた入口を追加
- 2026-09-15 変更 rules/git.md: ブランチ保護を設定しない方針を明記。組織の GitHub プランでは private リポジトリに設定できないため、マージ条件は運用で守る
- 2026-09-15 追加 .claude/commands/, scripts/notion.mjs: 案件資料からプロジェクト、タスク、PR を作る 3 コマンドと、Notion を読み書きする CLI を追加
- 2026-09-15 追加 rules/notion.md: Notion のルールを新設。階層と置き場所、ページとデータベースの書き方、各データベースの使い分け、同期スクリプトが更新する列、GitHub との対応、権限と秘密情報
- 2026-09-15 追加 rules/git.md, templates/PULL_REQUEST_TEMPLATE.md: PR とタスクの紐付けを追加。1 PR 1 タスク、タイトルへのタスク ID、本文冒頭のタスクリンク、タスク側からの逆引き、ステータス追従
- 2026-09-10 変更 rules/ ほか: 統合後に変化したルール強度、重複基準、行数基準、単体利用時の説明を修正
- 2026-09-10 変更 rules/: 23 個のルール文書を 7 個のカテゴリ文書へ統合し、重複する例とチェックリストを削減
- 2026-09-10 変更 rules/general.md: 簡潔な文章、既存ツールの再利用、OCR の標準ツールを追加
- 2026-09-10 変更 rules/frontend.md: 推奨技術、外部データ検証、利用者視点のテスト、実画面確認を追加
- 2026-09-10 変更 rules/10_git/branch.md ほか: ブランチ運用を main / dev の 2 段構成に変更。作業ブランチは dev から切り dev へ PR、main へは dev からまとめて PR。pull_request.md、commit.md、60_ci/pipeline.md の main 言及を合わせて修正
- 2026-09-10 変更 rules/10_git/pull_request.md, templates/PULL_REQUEST_TEMPLATE.md: 本文は「目的」から始め対象ファイルと見どころを書く形式に変更。出す前のセルフチェック 7 項目、積み上げ PR のマージ順序と方式を追加
- 2026-09-10 追加 全体: リポジトリ初版。rules/ 配下 7 ディレクトリと templates/ を作成

### 旧ルールファイルの移行先

| 旧パス | 新パス |
| --- | --- |
| `rules/00_general/*.md` | `rules/general.md` |
| `rules/10_git/*.md` | `rules/git.md` |
| `rules/20_docs/*.md` | `rules/docs.md` |
| `rules/30_src/*.md` | `rules/source.md` |
| `rules/40_frontend/*.md` | `rules/frontend.md` |
| `rules/50_testing/*.md` | `rules/testing.md` |
| `rules/60_ci/*.md` | `rules/ci.md` |
