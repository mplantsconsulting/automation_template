---
description: マージ済みのタスクを、実績工数を聞いてから完了にし、親の現在地と見積との差を直す
argument-hint: [TSK-000 | タスク URL]
allowed-tools: Read, Write, Bash(node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs:*), Bash(gh pr view:*), Bash(git branch:*), Bash(node ${CLAUDE_PLUGIN_ROOT}/scripts/worklog.mjs:*)
---

`rules/`、`reference/`、`templates/`、`aws/` は、作業中のリポジトリではなく、このプラグインの `${CLAUDE_PLUGIN_ROOT}` の下にある。この手順のリンク先もそこから開く。Claude Code 以外でこのファイルを開いた場合は、`${CLAUDE_PLUGIN_ROOT}` を automation_template の場所と、`$0`、`$1` を 1 番目、2 番目の引数と読み替える。引数が無いときは「番号を省いたとき」に従う。

`notion.mjs` は、この手順に書いたとおり `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs <コマンド>` の形で、1 回に 1 つずつ呼ぶ。`cd` で移ってから相対パスで呼んだり、`&&` や `;` でほかのコマンドとつないだりすると、許可の設定に当たらず、利用者に毎回確認が出る。

タスク `$0` を完了にし、実績工数を入れる。子タスクなら、親の本文の「現在地」とステータスも直す。

実績の決まりは [rules/estimate.md](../../rules/estimate.md) の「実績」、親の本文の書き方は [rules/notion.md](../../rules/notion.md) の「親タスク」に従う。
質問は手順 5 の 1 回にまとめ、Notion へは手順 6 の承認の後にだけ書き込む。

## 番号を省いたとき

番号を付けずに呼ばれたときは、次のとおりタスクを決め、以下の `$0` をその番号と読み替える。

1. `git branch --show-current` が `dev` と `main` 以外なら、`gh pr view --json url,state,body` で今のブランチの PR を読み、本文の 1 行目 `タスク: [TSK-000 …](…)` から番号を取る。
2. 取れなければ、`node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs repo-get` で、今いるリポジトリに紐付いたプロジェクトを読む。`projects` のうち完了していないものが 1 件ならそれを使う。0 件か複数なら、候補を示してプロジェクトを聞く。`node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs project-get <PJ-000>` の `tasks` から、ステータスが `レビュー` で担当者（`assignees`）が `me` の人のものを候補にする。複数なら一覧を示し、どれを閉じるかを聞く。
3. 決めた番号は、手順 5 の質問の冒頭に「対象：TSK-000 <名前>（違えば番号を）」と示す。

## 手順

### 状態を読む

1. `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs task-get $0` でタスクを読む。`children` が空でなければ子のある親、`parent` があれば子、どちらも無ければ子のない親として進める。
2. 既に `完了` で実績も入っている場合は、その値を示し、入れ直すかを手順 5 で聞く。

### マージを確かめる

3. 子のない親と子タスクは、`prUrls` の PR ごとに `gh pr view <URL> --json state,mergedAt,baseRefName,title` で状態を見る。

   - マージされていない PR があれば、その場で止めて伝える。**マージはしない。** 利用者が判断する。
   - `prUrls` が空なら、PR の要らないタスク（PM の作業、学習・調査、説明資料など）かを手順 5 で確かめる。
   - 子のある親は、`children` がすべて `完了` で、すべてに `actualHours` が入っていることを確かめる。そろっていなければ、残っている子を示して止める。

4. 子のない親と子タスクは、`node ${CLAUDE_PLUGIN_ROOT}/scripts/worklog.mjs --task $0` で、PR のブランチで交わした Claude Code の会話から作業時間を出す。会話の間が 30 分を超えた時間は、離席か退勤とみなして数えていない。`found` が false（PR が無い、本文の 1 行目にタスクが無い）か、`recorded` が false（そのブランチの会話が残っていない。別の PC や Codex で作業した、など）なら、候補は出さず、そのことを手順 5 で示す。

### 書き込む内容を作る

5. 次を 1 つのメッセージで示し、利用者に聞く。

   - **実績工数**（子のある親では聞かない）。手順 4 の `hours` を「履歴からの候補」として、日数、会話の数、最初と最後の日付と一緒に示す。Claude Code を使わなかった時間（打ち合わせ、手で書いた作業、Notion での作業）は入っていないので、あれば足して答えるよう添える。`maybeTruncated` が true なら、`historyKeptSince` より前の会話は保存期間を過ぎて消えていて、少なく出ている恐れがあることも添える。候補をそのまま入れず、利用者の答えを入れる。見積の値を写さず、推測で埋めない。比べる材料として、親の見積と、ほかの子の実績の合計を添える。待ち時間は入れない（[rules/estimate.md](../../rules/estimate.md) の「数える時間」）。
   - `タスク種別` が空の子なら、[reference/estimate-baseline.md](../../reference/estimate-baseline.md) から候補を 1 つ添える。種別は Notion で利用者が付ける。
   - 子タスクなら、親の「現在地」の書き換え案。今日の日付を見出しに付け、いま何が進んでいて何を待っているかを 5 行以内で書く。今の本文は `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs body-get <親の TSK>` で読む。
   - 子タスクで、この子を閉じると親の子がすべて `完了` になるなら、親も完了にするか。
   - 親を閉じるなら、`node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs project-estimate <PJ> --dry-run` の親の行で、見積と実績の合計の差を示す。差が大きければ、理由を親の本文の「見積」の末尾に残す案を添える。
   - 子が残っているのに、子の実績の合計が親の見積に届く、または超えるなら、そのことを知らせる。

6. 答えを入れた内容を `--dry-run` で示し、**利用者の承認を取ってから**書き込む。

### 書き込む

7. タスクを完了にする。子のある親には `--actual` を付けない。

   ```bash
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs task-status $0 --status 完了 --actual <時間>
   ```

8. 子タスクなら、親の「現在地」を差し替える。中身は一時ファイルに書き、見出しは含めない。

   ```bash
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs body-section <親の TSK> --heading 現在地 \
     --new-heading "現在地（YYYY-MM-DD）" --md <現在地の中身のパス>
   ```

9. 親のステータスを直す。子がすべて完了なら、親を完了にする。子のどれかが進行中かレビューで、親が `未着手` なら `進行中` にする。

   ```bash
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs task-status <親の TSK> --status 完了
   ```

10. 親を閉じて差の理由を残すことになったら、「見積」の節の末尾へ足す。

    ```bash
    node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs body-section <親の TSK> --heading 見積 --append --md <理由のパス>
    ```

### 報告する

11. 閉じたタスク、入れた実績、親の見積と実績の合計を報告する。プロジェクトの親がすべて完了したら、次に `/ccg:finish <PJ>` を実行できることを伝える。

## 注意

- 節の中身を書く一時ファイルは、リポジトリの外に置く。案件のリポジトリの中に置くと、コミットに混ざる。
- `body-section` はその節だけを書き換える。親の本文全体を `body-set` で書き直すと、「子タスク」のページメンションが消える。
