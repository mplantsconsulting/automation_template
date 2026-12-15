---
description: すべてのタスクが閉じたプロジェクトを完了にし、見積と実績の差をまとめ、削減時間を先方の回答で置き換える
argument-hint: [PJ-000 | プロジェクト URL]
allowed-tools: Read, Write, Bash(node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs:*), Bash(node ${CLAUDE_PLUGIN_ROOT}/scripts/worklog.mjs:*)
---

`rules/`、`reference/`、`templates/`、`aws/` は、作業中のリポジトリではなく、このプラグインの `${CLAUDE_PLUGIN_ROOT}` の下にある。この手順のリンク先もそこから開く。Claude Code 以外でこのファイルを開いた場合は、`${CLAUDE_PLUGIN_ROOT}` を automation_template の場所と、`$0`、`$1` を 1 番目、2 番目の引数と読み替える。引数が無いときは「番号を省いたとき」に従う。

`notion.mjs` は、この手順に書いたとおり `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs <コマンド>` の形で、1 回に 1 つずつ呼ぶ。`cd` で移ってから相対パスで呼んだり、`&&` や `;` でほかのコマンドとつないだりすると、許可の設定に当たらず、利用者に毎回確認が出る。

プロジェクト `$0` を完了にする。見積と実績の差をまとめ、削減時間の概算を先方の回答で置き換える。

実績と削減時間の決まりは [rules/estimate.md](../../rules/estimate.md) の「実績」と「削減時間の見積」、先方への質問は [rules/client.md](../../rules/client.md) に従う。
質問は手順 6 の 1 回にまとめ、Notion へは手順 7 の承認の後にだけ書き込む。

先方の回答は完了の後に届くことが多い。完了だけを先に済ませ、回答が届いたらもう一度 `/ccg:finish $0` を実行する。完了済みのプロジェクトでは、手順 1〜5 を飛ばして削減時間だけを扱う。

## 番号を省いたとき

番号を付けずに呼ばれたときは、`node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs repo-get` で、今いるリポジトリに紐付いたプロジェクトを読む。`projects` が 1 件ならそれを使う。0 件か複数なら、候補を示してプロジェクトを聞く。以下の `$0` をその番号と読み替え、手順 6 の質問の冒頭に「対象：PJ-000 <名前>（違えば番号を）」と示す。

## 手順

### 閉じられるかを確かめる

1. `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs project-get $0` でタスクを読む。
2. 完了していないタスクと、子のないタスクで `actualHours` が空のものを洗い出す。あれば止めて一覧を示し、`/ccg:done` で閉じるよう伝える。要らなくなったタスクを消すか（`task-archive`）は利用者が決める。

### 見積と実績をまとめる

3. `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs project-estimate $0 --dry-run` と `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs project-status $0 --status 完了 --dry-run` で、親ごとの見積と実績、合計、実績 ÷ 見積を出す。あわせて、`project-get` の子タスクから種別ごとの実績の合計を出す。基準を直すときの材料になる（[rules/estimate.md](../../rules/estimate.md) の「基準の見直し」）。
4. `node ${CLAUDE_PLUGIN_ROOT}/scripts/worklog.mjs --by-task` で、PR のあるタスクごとに、会話の履歴から出した作業時間を出す。`project-get` の子のないタスクの `actualHours` と並べ、差が大きいタスク（目安：2 倍以上か半分以下）に印を付ける。`recorded` が false のタスクは「記録なし」とし、印を付けない。`maybeTruncated` が true のタスクは、`historyKeptSince` より前の会話が保存期間を過ぎて消えていて、履歴の値が少なく出ている恐れがあると添える。
5. 見積から大きく外れた親は、親の本文の「見積」に理由が残っているかを `body-get` で見る。残っていなければ、理由を手順 6 で聞く。

### 削減時間を確かめる

6. `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs body-get $0` で「削減時間の見積」の節を読み、次を 1 つのメッセージで示して聞く。

   - 手順 3 と 5 の表と、理由が要る親。完了済みで手順 1〜5 を飛ばしたときは省く。
   - 手順 4 の表と、実績を直すタスクがあるか。直すなら直した値を答えてもらう。
   - 先方の回答が手元にあるか。あれば、回答の日付、回答者、業務ごとの自動化後の 1 回の時間と月の回数、運用の月の時間を貼ってもらう。
   - 回答がまだなら、先方への質問の下書きを添える。下書きは [rules/client.md](../../rules/client.md) の「送る前の振り分け」を通し、概算の内訳の業務ごとに、自動化後の実際の時間だけを聞く。送るのは利用者が行う。

7. 答えを入れて、書き込む内容を `--dry-run` で示し、**利用者の承認を取ってから**書き込む。

### 書き込む

8. プロジェクトを完了にする。完了日も入る。完了済みなら飛ばす。

   ```bash
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs project-status $0 --status 完了
   ```

9. 手順 6 で実績を直すことになったタスクに、直した値を入れる。プロジェクトを完了にした後でも入れられる。

   ```bash
   node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs task-status <TSK> --status 完了 --actual <時間>
   ```

10. 親の差の理由を聞いたら、その親の「見積」の末尾へ足す。

    ```bash
    node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs body-section <親の TSK> --heading 見積 --append --md <理由のパス>
    ```

11. 先方の回答があれば、「削減時間の見積」の節の末尾に、日付と回答者を付けて回答の内訳を足す。概算は消さずに残す。続けて、自動化前と後の月の時間を回答の値に置き換える。

    ```bash
    node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs body-section $0 --heading 削減時間の見積 --append --md <回答の節のパス>
    node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs project-savings $0 --before <時間> --after <時間> --answer
    ```

    回答で削減が出ていなくても、回答のまま入れる。理由は回答の節に書く。

### 報告する

12. 完了日、見積と実績の合計と比、種別ごとの実績、月の削減時間（概算か回答か）を報告する。回答がまだなら、届いたら `/ccg:finish $0` をもう一度実行するよう伝える。

## 注意

- 節の中身を書く一時ファイルは、リポジトリの外に置く。案件のリポジトリの中に置くと、コミットに混ざる。
- `project-status --status 完了` は、完了していないタスクか、実績の空いた子のないタスクがあると止まる。
- 削減時間と削減額は Notion の数式が出す。列に手で入れない。
- 回答の節の見出しは、「削減時間の見積」より下の段（`###`）にする。同じ段にすると、次の節として扱われる。
