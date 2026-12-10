---
description: 案件のリポジトリを GitHub に作り、雛形を写してプラグイン ccg を有効にし、Notion のプロジェクトへ紐付ける
argument-hint: [PJ-000 | プロジェクト URL] [リポジトリ名]
allowed-tools: Read, Glob, Write, Bash(node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs:*), Bash(gh repo view:*), Bash(gh repo create:*), Bash(gh repo edit:*), Bash(git:*), Bash(mkdir:*), Bash(cp:*), Bash(ls:*)
---

`rules/`、`reference/`、`templates/`、`aws/` は、作業中のリポジトリではなく、このプラグインの `${CLAUDE_PLUGIN_ROOT}` の下にある。この手順のリンク先もそこから開く。Claude Code 以外でこのファイルを開いた場合は、`${CLAUDE_PLUGIN_ROOT}` を automation_template の場所と、`$0`、`$1` を 1 番目、2 番目の引数と読み替える。引数が無いときは「番号を省いたとき」に従う。

`notion.mjs` は、この手順に書いたとおり `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs <コマンド>` の形で、1 回に 1 つずつ呼ぶ。`cd` で移ってから相対パスで呼んだり、`&&` や `;` でほかのコマンドとつないだりすると、許可の設定に当たらず、利用者に毎回確認が出る。

プロジェクト `$0` のリポジトリ `$1` を作る。雛形を写してプラグイン ccg を有効にし、`dev` を既定のブランチにして、Notion のリポジトリに登録する。

共通ルール、コマンド、`notion.mjs` はプラグインから読むので写さない。写すのは、案件ごとに書き足す雛形と、GitHub や CI がリポジトリの中から読むものだけにする。

ブランチの決まりは [rules/git.md](../../rules/git.md)、リポジトリの登録は [rules/notion.md](../../rules/notion.md) の「タスク」に従う。ブランチ保護は設定しない（[rules/git.md](../../rules/git.md) の「マージ」）。
質問は手順 6 の 1 回にまとめ、GitHub と Notion へは手順 7 の承認の後にだけ書き込む。

## 番号を省いたとき

- 番号を付けずに呼ばれたときは、この会話の `/ccg:start` で作ったか選んだプロジェクトを使う。無ければ、番号かプロジェクト名を聞く。
- リポジトリ名が無いときは、プロジェクト名から英小文字とハイフンの名前の案を作り、手順 6 で示して確かめる。
- 以下の `$0` と `$1` は、決めた番号と名前に読み替える。

## 手順

### 確かめる

1. `node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs project-get $0` でプロジェクトを確かめる。
2. 作る先の組織は、automation_template と同じにする。`${CLAUDE_PLUGIN_ROOT}/templates/claude-settings.json` の `repo`（`<組織>/automation_template`）から取り、決め打ちしない。
3. 同じ名前のリポジトリが無いことを `gh repo view <組織>/$1` で確かめる。あれば止めて、既存のものを紐付けるだけにするかを聞く。
4. 手元の作業場所は、今いるリポジトリと同じ階層の `../$1` にする。既にあって空でなければ止める。空なら、そのまま使う。今いるリポジトリの中には作らない。

### 写すものを決める

5. 次を写す。写し元はすべて `${CLAUDE_PLUGIN_ROOT}` の下にある。

   | 写すもの | 写し先 |
   | --- | --- |
   | `templates/claude-settings.json` | `.claude/settings.json`（プラグイン ccg を有効にする） |
   | `templates/PULL_REQUEST_TEMPLATE.md` | `.github/PULL_REQUEST_TEMPLATE.md` |
   | `templates/ISSUE_TEMPLATE/` | `.github/ISSUE_TEMPLATE/` |
   | `templates/CLAUDE_template.md` | `CLAUDE.md` と `AGENTS.md`（同じ内容） |
   | `templates/README_template.md` | `README.md` |
   | `templates/docs/` | `docs/` |
   | `templates/.markdownlint.jsonc` | `.markdownlint.jsonc` |
   | `aws/templates/aws.md` | `docs/aws.md`（AWS の案件だけ） |

   `rules/`、`reference/`、`aws/`、`skills/`、`scripts/` は写さない。`.gitignore` は新しく作り、`.env` を必ず入れる。言語ごとの行は、実装を始めるときに足す。

### 確認する

6. 次を 1 つのメッセージで示し、聞く。

   - 作るリポジトリ：`<組織>/$1`、private、既定のブランチ `dev`
   - 手元の場所：`../$1`
   - 手順 5 の表
   - Notion：リポジトリの行を作り、`$0` へ紐付ける
   - 聞くこと：AWS を使う案件か（`docs/aws.md` を写すか）。`CLAUDE.md` の「プロジェクト概要」に書く内容を、プロジェクトの本文から案として添える。

7. **利用者の承認を取ってから**作る。

### 作る

8. 手元に作り、写して、最初のコミットを作る。ステージするものは写したものを名指しする（[rules/git.md](../../rules/git.md) の「コミット」）。

   ```bash
   mkdir -p ../$1 && git -C ../$1 init -b main
   # 手順 5 の表のとおりに cp で写し、.gitignore を作る
   git -C ../$1 add .claude .github docs CLAUDE.md AGENTS.md README.md .markdownlint.jsonc .gitignore
   git -C ../$1 commit -m "chore: 雛形を取り込み、プラグイン ccg を有効にする"
   ```

9. GitHub に作り、`dev` を既定のブランチにする。最初のコミットだけは `main` へ直接 push する（[rules/git.md](../../rules/git.md) の「例外」）。

   ```bash
   gh repo create <組織>/$1 --private --source=../$1 --remote=origin --push
   git -C ../$1 switch -c dev && git -C ../$1 push -u origin dev
   gh repo edit <組織>/$1 --default-branch dev
   ```

10. Notion に登録し、プロジェクトへ紐付ける。

    ```bash
    node ${CLAUDE_PLUGIN_ROOT}/scripts/notion.mjs repo-create --full <組織>/$1 --project $0 \
      --url https://github.com/<組織>/$1 --visibility private --branch dev
    ```

### 報告する

11. リポジトリの URL、手元の場所、Notion の行を報告する。`CLAUDE.md`、`README.md`、`docs/` の「(記入)」が残っていることを伝え、次は `../$1` へ移り、親タスクに着手するときに `/ccg:split TSK-000`（親の番号）で子タスクを作れることを伝える。以降の作業は案件のリポジトリで行う。

## 注意

- public にするのは、利用者が明示したときだけにする。
- `NOTION_TOKEN` の入った `.env` は写さない。automation_template の README の「準備」で `NOTION_ENV_FILE` を設定していれば、案件のリポジトリでもそのまま使える。
- ルールやコマンドを直したいときは、案件のリポジトリではなく automation_template を直す。マージすれば、プラグインの更新で全案件に届く。
