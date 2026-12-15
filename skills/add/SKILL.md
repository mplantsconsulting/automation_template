---
description: 途中で増えた要件を、今のタスクと照らして振り分け、親タスクの追加、親の範囲と見積の更新、子タスクの追加を Notion に反映する
argument-hint: [追加の内容の資料のパス]
allowed-tools: Read, Glob, Grep, Write, Bash(node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs:*)
---

`rules/`、`reference/`、`templates/`、`aws/` は、作業中のリポジトリではなく、このプラグインの `${CLAUDE_PLUGIN_ROOT}` の下にある。この手順のリンク先もそこから開く。Claude Code 以外でこのファイルを開いた場合は、`${CLAUDE_PLUGIN_ROOT}` を automation_template の場所と、`$0` を 1 番目の引数と読み替える。

`notion.mjs` は、この手順に書いたとおり `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs <コマンド>` の形で、1 回に 1 つずつ呼ぶ。`cd` で移ってから相対パスで呼んだり、`&&` や `;` でほかのコマンドとつないだりすると、許可の設定に当たらず、利用者に毎回確認が出る。

進行中のプロジェクトに増えた要件を、今のタスクに反映する。見積と範囲の決まりは [rules/estimate.md](../../rules/estimate.md)、タスクと本文の決まりは [rules/notion.md](../../rules/notion.md) に従う。

利用者とのやり取りは、確認の 1 回だけにする。聞くのは、資料から分からず、書き込みに要ることだけにする。先方への伝え方（追加の見積を伝えるか、どう伝えるか）は、利用者に頼まれたときだけ扱う。Notion へは、手順 6 の承認の後にだけ書き込む。

## 手順

### 受け取る

1. 追加の内容を受け取る。`$0` があればそのファイルを読む。無く、呼んだときのメッセージにも内容が無ければ、最初の返答で「追加の内容を、ファイルのパス、貼り付け、口頭のどれかで教えてください」とだけ聞く。
2. `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs repo-get` で、今いるリポジトリに紐付いたプロジェクトを決める。`projects` のうち完了していないものが 1 件ならそれを使う。0 件か複数なら、手順 3 へ進む前に、候補を示してプロジェクトを聞く。手順 1 で内容も聞くときは、同じ問いにまとめる。プロジェクトが決まるまで、手順 3 以降に進まない。

### 照らす

3. `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs project-get <PJ-000>` でタスクを、`node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs body-get <PJ-000>` でプロジェクトの「要件の概要」「見積」「マイルストーン」を読む。親タスクごとに `body-get` で「目的」（範囲）、「見積」、「子タスク」を読む。
4. 追加の内容を 1 件ずつ、次のどれかに振り分ける。迷うものは推測で決めず、手順 5 で聞く。

   | 振り分け | 当たるもの | 書き込むこと |
   | --- | --- | --- |
   | 範囲内 | 今ある親の目的に書いた範囲に、もう入っている | なし |
   | 親の範囲を広げる | 今ある親の機能のまとまりに入るが、目的の範囲（何を、いくつ）を超える | 親の目的、見積、子タスク（親が着手前なら箇条書きの案、着手後なら子の行） |
   | 親を足す | 今ある親のどれにも入らない、新しい機能のまとまり | 親タスク（見積と、すべての見出しの本文）。番号は今ある親の続きにする |

   - 親を足すか広げるかは、[rules/notion.md](../../rules/notion.md) の「タスク」（1 つの親に子が 6 件を超えない）で判断する。
   - 広げる分と足す分の見積は、[rules/estimate.md](../../rules/estimate.md) と [reference/estimate-baseline.md](../../reference/estimate-baseline.md) に従い、目的に書いた範囲だけを見て作る。今ある見積は、追加と関係なく作り直さない。
   - 作った後で、今ある親と子（箇条書きと行の両方）と重複していないかを、[rules/estimate.md](../../rules/estimate.md) の「重複と過剰の確認」に従って確かめる。
   - 完了した親は広げず、親を足す。
   - 子の行を足すのは、着手済みの親だけにする。名前は `N-M. 具体的な作業` で、M は今ある子の続きにする。着手前の親には、箇条書きの案だけを足す。

### 確かめる

5. 次を 1 つのメッセージで示す。

   - 振り分けの表（追加の内容ごとに、振り分け、対象の親、理由）
   - 広げる親と足す親ごとに、目的の範囲の書き換え案と見積の内訳。プロジェクトの見積の合計（平均と 85% の値）の前と後
   - 足す子（行か箇条書きか）の名前
   - 書き込む内容の一覧
   - 聞くこと。次のうち、分からないものだけを聞く。分かっているものは聞かない
     - 振り分けに迷った内容の扱い
     - 範囲の数（何を、いくつ）が資料から分からないもの
     - 追加を合意した日と相手（「要件の概要」に残すため）
     - マイルストーンがあり、増えた見積で間に合わない恐れがあるとき、マイルストーンを直すか
     - 自動化する業務が増えるとき、その業務の月の回数と、自動化の前と後の 1 回の時間（削減時間を直すため）

6. 答えを入れた内容を、書き込むコマンドの `--dry-run` で示し、**利用者の承認を取ってから**書き込む。答えで内容が変わらなければ、手順 5 の承認をそのまま使い、見せ直さない。

### 書き込む

7. 親を足すときは、見積と一緒に作り、本文にすべての見出しを書く。「子タスク」は箇条書きの案、「現在地」は今日の日付で「未着手。子タスクは案の段階」とする。担当者は、利用者がほかの人を指定しない限り `me` にする。

   ```bash
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs task-create --project PJ-000 --name "4. 追加の機能のまとまり" \
     --estimate 12 --kind 開発 --priority 中 --assignee me
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs body-set TSK-000 --md <本文のパス>
   ```

8. 親の範囲を広げるときは、見積と、本文の「目的」「見積」「子タスク」「進め方」を直す。子を足したら、着手前の親でも「進め方」を直す（[rules/notion.md](../../rules/notion.md) の「親タスク」）。着手済みの親には子の行を足す。追加の経緯は、親の「決定事項と未決事項」の末尾に足す。

   ```bash
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs task-estimate TSK-000 --estimate 20
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs body-section TSK-000 --heading 目的 --md <目的のパス>
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs body-section TSK-000 --heading 見積 --md <見積のパス>
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs task-create --project PJ-000 --parent TSK-000 \
     --name "2-4. 追加の作業" --kind 開発 --priority 中 --assignee me          # 着手済みの親だけ
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs body-section TSK-000 --heading 子タスク --md <子タスクのパス>
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs body-section TSK-000 --heading 進め方 --md <進め方のパス>
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs body-section TSK-000 --heading 決定事項と未決事項 --append --md <経緯のパス>
   ```

9. プロジェクトを直す。予想開発時間を親の見積の合計にし、本文の「見積」を書き換え、「要件の概要」の末尾に追加の内容を、日付と合意した相手を付けて足す。削減時間やマイルストーンを直すと決めたときだけ、それも直す。

   削減時間を直すときは、`project-savings` が前と後の月の時間を丸ごと置き換えることに気をつける。先に `--dry-run` を付けて今の値（`previous`）を出し、それに増える業務の前と後の月の時間を足した合計を入れる。本文の「削減時間の見積」の内訳には、増える業務の行と前提を足す。

   ```bash
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs project-estimate PJ-000
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs body-section PJ-000 --heading 見積 --md <見積のパス>
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs body-section PJ-000 --heading 要件の概要 --append --md <追加の内容のパス>
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs project-savings PJ-000 --before <今の前 + 増える分> --after <今の後 + 増える分>   # 削減時間を直すときだけ
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs body-section PJ-000 --heading 削減時間の見積 --append --md <増える業務の行と前提のパス>   # 同上
   ```

10. 足した親と子、直した親、見積の合計の前と後を報告する。足した親に着手するときは `/ccg:split` で子の行を作ることを伝える。

## 注意

- 追加の資料は、受け取ったものを直さない。資料を残すときは、`page-create` でプロジェクトの子ページ「追加の資料（<日付>）」にし、「資料」の節からページメンションで引く。
- 「要件の概要」に足す節の見出しは、`###` にする（例：`### 追加（2026-12-15、先方の〇〇さんと合意）`）。`##` にすると、次の節として扱われる。
- プロジェクトや親の本文に、書き込む見出し（「要件の概要」「見積」「決定事項と未決事項」など）が無いときは、`body-section` が止まる。手順 5 でそのことを示し、承認を得てから `body-set <番号> --append --md <見出しを含む中身のパス>` で本文の末尾に節を足す。
- 一時ファイルは、作業中のリポジトリの外に置く。
- 範囲内と振り分けたものは書き込まない。報告で、どの親の範囲に入っているかだけを示す。
