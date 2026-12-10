---
description: 着手する親タスクの子タスクの案を見直し、Notion に子タスクの行として登録する
argument-hint: [親の TSK-000 | 親タスク URL] [案件資料のパス]
allowed-tools: Read, Glob, Grep, Write, Bash(node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs:*)
---

`rules/`、`reference/`、`templates/`、`aws/` は、作業中のリポジトリではなく、このプラグインの `${CLAUDE_PLUGIN_ROOT}` の下にある。この手順のリンク先もそこから開く。Claude Code 以外でこのファイルを開いた場合は、`${CLAUDE_PLUGIN_ROOT}` を automation_template の場所と、`$0`、`$1` を 1 番目、2 番目の引数と読み替える。引数が無いときは「番号を省いたとき」に従う。

`notion.mjs` は、この手順に書いたとおり `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs <コマンド>` の形で、1 回に 1 つずつ呼ぶ。`cd` で移ってから相対パスで呼んだり、`&&` や `;` でほかのコマンドとつないだりすると、許可の設定に当たらず、利用者に毎回確認が出る。

親タスク `$0` に着手するときに、本文の「子タスク」の箇条書きを見直し、子タスクの行として Notion に登録する。

親タスク、見積、子タスクの案は `/ccg:start` で作ってある前提で進める。子タスクには見積を入れない。
扱うのは `$0` の親 1 つだけにする。着手しない親の子は箇条書きのまま残す（[rules/notion.md](../../rules/notion.md) の「タスク」）。
ルールは [rules/notion.md](../../rules/notion.md)、[rules/estimate.md](../../rules/estimate.md)、[rules/git.md](../../rules/git.md) に従う。

子の名前は `N-M. 具体的な作業` にし、番号を親にそろえる（[rules/notion.md](../../rules/notion.md) の「タスク」）。

## 番号を省いたとき

番号を付けずに呼ばれたときは、次のとおり親を決め、以下の `$0` をその番号と読み替える。

1. `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs repo-get` で、今いるリポジトリに紐付いたプロジェクトを読む。`projects` のうち完了していないものが 1 件ならそれを使う。0 件か複数なら、候補を示してプロジェクトを聞く。
2. `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs project-get <PJ-000>` の `tasks` から、親（`isParent`）のうち、完了しておらず、子の行がまだ無い（ほかのタスクの `parent` にその番号が無い）ものを、名前の番号順に並べ、先頭を候補にする。候補が無ければ、そう伝えて止める。
3. 「TSK-000 <名前> を分けます（違えば番号を）」と 1 行で示し、待たずに手順 1 へ進む。手順 8 の確認でも示す。

## 手順

### 現状を読む

1. `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs task-get $0` で親を取得する。次のどれかに当たれば、その場で止めて理由を伝える。

   - `parent` がある（`$0` が子タスク）
   - `estimateHours` が空。先に `/ccg:start` の「往復 4」を行うよう伝える
   - `children` が空でない（子タスクの行が既にある）。足したい子があるなら、1 件ずつ `task-create` で足すよう伝える

2. `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs project-get <task-get の project の番号>` で、同じプロジェクトの親と子を取得する。`parent` が子の親の番号を示す。
3. `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs body-get $0` で親の本文を読む。「目的」「見積」「子タスク」の箇条書きを確かめる。
4. 重複を比べるため、他の親の本文も `body-get` で読む。`$1` があればその資料も、なければプロジェクトの本文の「要件の概要」を読む。

### 子タスクの案を見直す

5. 箇条書きの案を、いまの状況（先に終わった親で分かったこと、決定事項の変化）に合わせて見直す。子の大きさと数の決まりは [rules/notion.md](../../rules/notion.md) の「タスク」と [rules/git.md](../../rules/git.md) の「Pull Request」に従う。あわせて次を守る。

   - 学習・調査だけの子タスクは、成果物(判断、資料、方針)を名前に含める。
   - 親の「目的」に書いた範囲を超える子を足さない。要ると気づいたら、手順 8 で範囲を足すかを聞く。

6. 重複と過剰な範囲を確かめ、工数を見直す。比べる相手は、同じ親の子どうし、他の親の目的と子（箇条書きと行の両方）。確かめ方と直してよい範囲は [rules/estimate.md](../../rules/estimate.md) の「重複と過剰の確認」に従う。子の数を数え直して見積を合わせない。
7. 各子タスクに次を決める。

   | 項目 | 引数 | 既定 |
   | --- | --- | --- |
   | タスク名 | `--name` | `N-M. ` で始める。動詞で終える |
   | 親タスク | `--parent` | 必須。`$0` |
   | 工数区分 | `--kind` | 開発 / PM |
   | タスク種別 | `--type` | 推奨。[reference/estimate-baseline.md](../../reference/estimate-baseline.md) の種別から 1 つ選ぶ。修正系の付け方は [rules/estimate.md](../../rules/estimate.md) の「種別の振り分け」に従う。迷う場合は省く |
   | 優先度 | `--priority` | 高 / 中 / 低 |
   | 担当者 | `--assignee` | `me`（AI を操作している人）。ほかの人にするのは、利用者が指定したときだけ |
   | 期日 | `--due` | プロジェクトの予定終了日とマイルストーンを超えない |

8. 次を 1 つのメッセージで示し、**利用者の確認を取る。**

   - 子タスクの表（タスク名、工数区分、タスク種別、優先度、担当者、期日）と、親の見積工数。箇条書きの案から変えた点
   - 重複と過剰の確認の結果（比べた範囲、消した作業、見積の前後。見つからなければそう書く）
   - 書き直す親の本文の「進め方」「子タスク」「現在地」
   - 見積を直す場合は、直した親の「見積」と、プロジェクトの本文の「見積」

   範囲を足すか、親の見積を直すかは利用者が決める。

### 登録する

9. 承認を取ってから、親を `進行中` にし、子タスクを登録する。`task-create` は、親が着手前のとき、子の名前が `N-M. ` で始まらないとき、N が親の番号と違うときに止まる。

   ```bash
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs task-status $0 --status 進行中
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs task-create --project PJ-000 --parent $0 \
     --name "1-1. 保管先の接続実装" --kind 開発 --type "バック（外部連携）" --priority 高 --assignee me
   ```

10. 親の本文の「進め方」「子タスク」「現在地」を書き直す。「子タスク」は箇条書きを消し、作った子をページメンションで並べる。書く内容は [rules/notion.md](../../rules/notion.md) の「親タスク」に従う。他の節を消さないよう、節ごとに `body-section` で書き換える。

    ```bash
    node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs body-section $0 --heading 進め方 --md <進め方のパス>
    node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs body-section $0 --heading 子タスク --md <子タスクのパス>
    node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs body-section $0 --heading 現在地 --new-heading "現在地（<今日の日付>）" --md <現在地のパス>
    ```

11. 手順 6 で見積を直した場合は、同じ日に次をすべて直す（[rules/notion.md](../../rules/notion.md) の「見積と実績の入れ先」）。直した親が `$0` 以外なら、その親の「目的」と「子タスク」も直す。

    ```bash
    node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs task-estimate TSK-000 --estimate 20
    node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs body-section TSK-000 --heading 見積 --md <見積のパス>
    node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs project-estimate PJ-000
    node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs body-section PJ-000 --heading 見積 --md <プロジェクトの見積のパス>
    ```

12. 登録後、親と子の構造を報告し、次に `/ccg:pr TSK-000` を実行できることを伝える。

## 注意

- 子タスクに `--estimate` を付けると `task-create` が止まる。
- ページメンションは `@{<pageId>|タイトル}` と書く。`pageId` は `task-create` の出力にある。`body-get` も同じ形で出すので、読んだ節をそのまま書き戻せる。
- Notion の既知の癖（優先度が `中` に戻る、など）と対処は [reference/notion-workspace.md](../../reference/notion-workspace.md) の「既知の癖」にある。
- ステータスは既定の `未着手` のままにする。着手時に `/ccg:pr` が更新する。
