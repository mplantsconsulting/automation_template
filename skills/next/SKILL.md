---
description: 今のリポジトリ、ブランチ、Notion の状態から次にするコマンドを選び、そのまま進める
allowed-tools: Read, Skill, Bash(node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs:*), Bash(gh pr view:*), Bash(gh pr list:*), Bash(git branch:*), Bash(git status:*)
---

`rules/`、`reference/`、`templates/`、`aws/` は、作業中のリポジトリではなく、このプラグインの `${CLAUDE_PLUGIN_ROOT}` の下にある。この手順のリンク先もそこから開く。Claude Code 以外でこのファイルを開いた場合は、`${CLAUDE_PLUGIN_ROOT}` を automation_template の場所と読み替える。

`notion.mjs` は、この手順に書いたとおり `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs <コマンド>` の形で、1 回に 1 つずつ呼ぶ。`cd` で移ってから相対パスで呼んだり、`&&` や `;` でほかのコマンドとつないだりすると、許可の設定に当たらず、利用者に毎回確認が出る。

今の状態を読んで、次にするコマンドを 1 つ選び、そのまま進める。状態を読む間は何も書き込まない。書き込みの前の確認は、選んだコマンドの手順に従う。

## 手順

### 状態を読む

1. `git branch --show-current` で今のブランチを、`gh pr view --json number,url,state,body` で今のブランチの PR を読む。git のリポジトリでなければ、どちらも飛ばす。
2. `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs repo-get` で、今いるリポジトリに紐付いたプロジェクトを読む。`projects` のうち完了していないものが複数なら、候補を示してどれを進めるかを聞く。
3. プロジェクトが決まれば、`node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs project-get <PJ-000>` でタスクを読む。`me` が自分の名前、`assignees` が各タスクの担当者になる。
4. `status` が `レビュー` で担当者が自分のタスクがあれば、`node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs task-get <TSK-000>` の `prUrls` の PR を `gh pr view <URL> --json state,mergedAt` で見る。

### 次を選ぶ

5. 上から順に見て、最初に当てはまったものを選ぶ。

   | 状態 | 次のコマンド |
   | --- | --- |
   | `repo-get` が失敗した（git のリポジトリでない、GitHub のリモートが無い）か、`found` が false | `/ccg:start`。新しい案件なら資料から、この案件のプロジェクトが Notion に既にあるなら入口 3 でリポジトリだけを紐付ける |
   | `projects` が空か、すべて完了 | `/ccg:start`（Notion に既にあるなら入口 3） |
   | プロジェクトに親タスクが無い | `/ccg:start`（入口 3） |
   | 自分のタスクのうち `レビュー` で、PR がマージ済み | `/ccg:done` |
   | 今のブランチの PR が開いている | マージ待ち。レビューを頼むか、自分で見直すなら `/ccg:review`。ここでは進めず、報告して終える |
   | タスクがルールの形になっていない（番号の無い親、3 段、子に見積、子のある親に実績、着手前の親の下に子の行） | `/ccg:arrange` |
   | 子タスクのうち、自分の担当か担当者が空で、`進行中` か `未着手` のものがある | `/ccg:pr` |
   | 完了していない親のうち、子の行がまだ無いものがある | `/ccg:split` |
   | すべてのタスクが完了し、プロジェクトが完了していない | まだ先方に渡していなければ `/ccg:deliver`、渡したなら `/ccg:finish`。どちらかを利用者に聞く |
   | 上のどれでもない（ほかの人のタスクだけが残っている、など） | 残っているタスクと担当者を示して終える |

6. 選んだコマンドと、そう選んだ理由を 1〜2 行で示す。番号を推し量れたものは添える（例：「次は `/ccg:pr`。TSK-000 1-2. ○○ が未着手で、担当があなたのため」）。

### 進める

7. 利用者の返事を待たず、選んだコマンドを Skill ツールで `ccg:<名前>` として呼ぶ。推し量った番号は引数に付けない。番号の決め方と確認は、そのコマンドの「番号を省いたとき」に任せる。Skill ツールが無い環境（Codex など）では、`${CLAUDE_PLUGIN_ROOT}/skills/<名前>/SKILL.md` を開き、その手順どおりに進める。
8. 手順 5 で「終える」となったもの、利用者に聞くことになったものは、ここで止める。

## 注意

- このコマンド自身は Notion にも GitHub にも書き込まない。
- 選び方に迷ったら推測で決めず、当てはまりそうなコマンドを 2 つまで示して利用者に選んでもらう。
