---
description: Notion のプロジェクトの親タスクを読んで子タスクへ分解する
argument-hint: <PJ-000 | プロジェクト URL> [案件資料のパス]
allowed-tools: Read, Glob, Grep, Write, Bash(node scripts/notion.mjs:*)
---

プロジェクト `$1` の親タスクを子タスクへ分解し、Notion に登録する。

親タスクと見積は `/start` で作ってある前提で進める。子タスクには見積を入れない。
ルールは [rules/notion.md](../../rules/notion.md) と [rules/git.md](../../rules/git.md) に従う。

子の名前は `N-M. 具体的な作業` にし、番号を親にそろえる（[rules/notion.md](../../rules/notion.md) の「タスク」）。

## 手順

### 現状を読む

1. `node scripts/notion.mjs project-get $1` でプロジェクトと既存タスクを取得する。`isParent` が `true` のものが親タスク。
2. 親タスクが無い場合、または見積の入っていない親がある場合は、その場で止める。先に `/start` の「往復 3. 親タスクと目的」と「往復 4. 見積」を行うよう伝える。
3. `$2` があればその資料を読む。なければプロジェクトページ本文、親タスクの本文、リポジトリの README を読む。

### 子タスクを作る

4. 親の目的から作業を分ける。子の大きさと数の決まりは [rules/notion.md](../../rules/notion.md) の「タスク」と [rules/git.md](../../rules/git.md) の「Pull Request」に従う。あわせて次を守る。

   - 学習・調査だけの子タスクは、成果物(判断、資料、方針)を名前に含める。
   - 既存タスクと重複するものは作らない。

5. 各子タスクに次を決める。

   | 項目 | 引数 | 既定 |
   | --- | --- | --- |
   | タスク名 | `--name` | `N-M. ` で始める。動詞で終える |
   | 親タスク | `--parent` | 必須。親の `TSK-000` |
   | 工数区分 | `--kind` | 開発 / PM |
   | タスク種別 | `--type` | 推奨。[reference/estimate-baseline.md](../../reference/estimate-baseline.md) の種別から 1 つ選ぶ。修正系の付け方は [rules/estimate.md](../../rules/estimate.md) の「種別の振り分け」に従う。迷う場合は省く |
   | 優先度 | `--priority` | 高 / 中 / 低 |
   | 担当者 | `--assignee` | `me`（AI を操作している人）。ほかの人にするのは、利用者が指定したときだけ |
   | 期日 | `--due` | プロジェクトの予定終了日を超えない |

   ```bash
   node scripts/notion.mjs task-create --project $1 --parent TSK-000 \
     --name "1-1. 保管先の接続実装" --kind 開発 --type "バック（外部連携）" --priority 高 --assignee me
   ```

6. 登録前に、親ごとにまとめた一覧を表で示す。列は タスク名、工数区分、タスク種別、優先度、担当者、期日 とし、親ごとに親の見積工数を添える。
7. 分けてみて親の見積が明らかに足りない、または余ると分かった場合は、登録前に指摘する。親の見積を直すかは利用者が決める。
8. **利用者の確認を取ってから** 登録する。
9. 親ごとに本文の「進め方」「子タスク」「現在地」を書き足す。見出しと書く内容は [rules/notion.md](../../rules/notion.md) の「親タスク」に従う。子タスクはページメンションで並べる。本文も**利用者に見せてから**書き込む。
10. 登録後、親と子の構造を報告し、次に `/pr TSK-000` を実行できることを伝える。

## 注意

- 親の見積を直した場合は、同じ日に `node scripts/notion.mjs project-estimate $1` で `予想開発時間` を入れ直す。
- Notion の既知の癖（優先度が `中` に戻る、など）と対処は [reference/notion-workspace.md](../../reference/notion-workspace.md) の「既知の癖」にある。
- ステータスは既定の `未着手` のままにする。着手時に `/pr` が更新する。
