# automation_template

社員とインターン生が、案件を同じ進め方で回すための道具箱です。
AI（Claude Code）のコマンドで、案件資料から Notion のプロジェクトと見積を作り、PR を社内のルールに沿ってレビューします。

中心になるのは次の 2 つのコマンドです。

| コマンド | できること |
| --- | --- |
| `/notion-project` | 案件資料から、Notion のプロジェクト、削減時間、親タスクと見積を、AI と 4 往復して作る |
| `/rule-review` | PR を、社内のルールに沿って漏れなくレビューし、見た範囲を表で示す |

ほかに、リポジトリの作成、子タスクの作成、実装と PR、タスクとプロジェクトの完了までのコマンドがあります（[コマンド](#コマンド)）。

## 目次

- [準備](#準備)
- [最初の 1 件を進める](#最初の-1-件を進める)
- [コマンド](#コマンド)
- [案件のリポジトリで使う](#案件のリポジトリで使う)
- [困ったとき](#困ったとき)
- [ルールと参照資料](#ルールと参照資料)
- [このリポジトリを直すとき](#このリポジトリを直すとき)

## 準備

一度だけ行います。

### 要るもの

| もの | 用途 | 確かめ方 |
| --- | --- | --- |
| [Claude Code](https://docs.claude.com/en/docs/claude-code/overview) | コマンドを動かす | `claude --version` |
| Node.js 20 以上 | Notion を読み書きするスクリプト | `node --version` |
| Git | リポジトリの操作 | `git --version` |
| [GitHub CLI](https://cli.github.com/)（`gh`） | PR の作成とレビュー。`mplantsconsulting` の組織に入っていること | `gh auth status` |
| Notion のトークン | Notion を読み書きする | 下の手順で受け取る |

### 1. リポジトリを手元に置く

```bash
git clone https://github.com/mplantsconsulting/automation_template.git
cd automation_template
```

### 2. Notion のトークンを受け取る

トークンは、使う人の区分ごとに分けています。自分の区分のトークンを、管理者から受け取ってください。

| 区分 | `--role` | 届くデータベース | 使えないコマンド |
| --- | --- | --- | --- |
| リーダー | `leader` | プロジェクト、タスク、リポジトリ、Issue/PR、クライアント、メンバー | なし |
| 社員 | `staff` | リーダーと同じ | なし |
| インターン | `intern` | プロジェクト、タスク、リポジトリ、Issue/PR | `/notion-project`。担当者の設定もできない |

トークンは、ほかの人に渡したり、チャット、ログ、CI に貼ったりしないでください。区分の全員で同じトークンを使っているため、1 人から漏れると、作り直して全員に配り直すことになります。

### 3. トークンを置いて、届く範囲を確かめる

どのリポジトリからでも使えるように、ホームディレクトリに置きます。トークンをコピーしてから、次を実行してください。トークンをコマンドに直接書くと、シェルの履歴に残るため、クリップボードから読み込みます（macOS の場合）。

```bash
printf 'NOTION_TOKEN=%s\n' "$(pbpaste)" > ~/.notion.env
chmod 600 ~/.notion.env
echo 'export NOTION_ENV_FILE=~/.notion.env' >> ~/.zshrc   # bash なら ~/.bashrc
source ~/.zshrc
node scripts/notion.mjs access-check --role <自分の区分>
```

最後のコマンドがエラーで止まらなければ、準備は終わりです。止まった場合は、出てきた内容を管理者に伝えてください。

## 最初の 1 件を進める

Claude Code をこのリポジトリで起動し、次の 1 文だけを伝えてください。

```text
start.md を読んで
```

AI が案件資料を求めてくるので、ファイルのパスか、内容の貼り付けで渡します。そのあとは AI の質問に答えていけば、Notion のプロジェクトと見積を作り、リポジトリを作って、最初の PR を出すところまで進みます。資料が手元にあれば、30 分ほどです。

AI は、Notion と GitHub へ書き込む前に、必ず内容を見せて承認を求めます。見せられた内容でよければ承認し、違えば直しを頼んでください。

流れと各手順で聞かれることは、[start.md](start.md) にあります。

## コマンド

Claude Code の中で、`/` から始めて入力します。優先度の高い順に並べています。

| 優先度 | コマンド | 使う場面 | 実行する場所 |
| --- | --- | --- | --- |
| 1 | [`/notion-project`](#notion-project) | 案件を始める | automation_template |
| 2 | [`/rule-review`](#rule-review) | PR をレビューする | 案件のリポジトリ |
| 3 | [`/task-pr`](#task-pr) | タスクを実装して PR を出す | 案件のリポジトリ |
| 4 | [`/task-close`](#task-close) | マージしたタスクを閉じる | 案件のリポジトリ |
| 5 | [`/notion-tasks`](#notion-tasks) | 親タスクを子タスクに分ける | 案件のリポジトリ |
| 6 | [`/repo-setup`](#repo-setup) | 案件のリポジトリを作る | automation_template |
| 7 | [`/project-close`](#project-close) | プロジェクトを完了にする | 案件のリポジトリ |

各コマンドで AI が行う手順の詳細は、[.claude/commands/](.claude/commands/) の同じ名前のファイルにあります。

### `/notion-project`

案件資料から、Notion のプロジェクト、削減時間、親タスクと見積を作ります。一気に作らず、テーマごとに AI と 4 往復します。

```text
/notion-project <案件資料のパス> [クライアント名]
```

| 往復 | テーマ | あなたがすること | Notion への書き込み |
| --- | --- | --- | --- |
| 1 | 要件の理解 | AI のまとめのずれを直し、足りない数（月の回数、1 回の時間など）に答える | なし |
| 2 | プロジェクトと削減時間 | プロジェクトの項目と、削減時間の内訳を確かめて承認する | プロジェクト、削減時間 |
| 3 | 親タスクと目的 | 親タスクの分け方と、目的に書く範囲（何を、いくつ）を決める | なし |
| 4 | 見積 | 親ごとの見積の内訳を確かめて承認する | 親タスク、見積、予想開発時間 |

- 案件資料は Markdown 1 枚です。背景、課題、やりたいこと、規模、スコープ、スコープ外、前提、想定効果、スケジュール感を書いておくと、往復 1 で聞かれることが減ります（書き方は [start.md](start.md) の「1. 案件資料を書く」）。
- 規模とスコープ外は、必ず数で書いてください。空だと、見積が少なく出て、タスクが際限なく増えます。
- 先方に伝える見積は、AI が出す「85% の値」を使ってください。
- 見積の決め方は [rules/estimate.md](rules/estimate.md)、種別と基準の値は [reference/estimate-baseline.md](reference/estimate-baseline.md) にあります。
- インターン用のトークンでは使えません。

### `/rule-review`

PR を、社内のルールに沿ってレビューします。読むだけで、コードも PR のコメントも書き換えません。

```text
/rule-review <PR 番号>
/rule-review              # 今のブランチの PR か、既定のブランチとの差分
```

AI は、変えたファイルごとに当てるルールを選び、次の 7 つの観点を必ず見ます。

- 正しさ
- エラーと境界
- セキュリティ
- テスト
- 重複とずれ
- 消えたもの
- 読みやすさ

結果は、次の形で返ってきます。

- 指摘ごとに、重さ（必須、提案、もともと）、問題、起きること、修正案、根拠のルールが付きます。
- 最後に、当てたルールと観点ごとの「指摘あり」「問題なし」「該当なし」の表が付きます。見ていない観点が無いことを、この表で確かめられます。

指摘を直すかどうかは、あなたが決めます。「解決して」と頼めば、AI が直します。コードのバグを深く探したいときは、Claude Code の `/code-review` を併用してください。

観点の選び方と指摘の書き方は [rules/review.md](rules/review.md) にあります。

### `/task-pr`

Notion のタスクを 1 件実装し、PR を作ってタスクに紐付けます。AI はマージしません。

```text
/task-pr <TSK-000>
```

- ブランチを `dev` から切り、テストを書いて実装し、PR を作ります。
- PR の差分が 300 行を超えそうなら、途中で止まってタスクの分け方を相談してきます。
- PR の書き方は [rules/git.md](rules/git.md) に従います。

### `/task-close`

PR をマージしたタスクを完了にします。

```text
/task-close <TSK-000>
```

- PR がマージ済みかを確かめてから、実績工数を聞いてきます。待ち時間を除いた、実際に手を動かした時間を答えてください。
- 親タスクの「現在地」とステータスも直します。
- 子の実績の合計が親の見積を超えそうなときは、そのことを知らせます。

### `/notion-tasks`

親タスクを、PR 1 本に収まる大きさの子タスクに分けます。子タスクには見積を入れません。

```text
/notion-tasks <PJ-000>
```

分けた一覧を見て承認します。分けてみて親の見積が合わないと指摘されたら、直すかを決めてください。

### `/repo-setup`

案件のリポジトリを GitHub に作ります。共通ルールとテンプレートを写し、Notion のプロジェクトに紐付けます。

```text
/repo-setup <PJ-000> <リポジトリ名>
```

- リポジトリは private で作り、`dev` を既定のブランチにします。手元では、automation_template と同じ階層に置きます。
- AWS を使う案件かを聞いてきます。使うなら `aws/` も写します。
- 作ったら、案件のリポジトリへ移って作業します。automation_template に案件のコードを置かないでください。

### `/project-close`

すべてのタスクが閉じたプロジェクトを完了にします。

```text
/project-close <PJ-000>
```

- 完了していないタスクや、実績工数が空いたタスクが残っていれば、止まって一覧を出します。
- 見積と実績の差を、親ごとと種別ごとにまとめます。
- 先方に、自動化した後の実際の作業時間を聞き、その回答で削減時間を置き換えます。回答がまだなら、質問の下書きを作ります。回答が届いたら、もう一度実行してください。

## 案件のリポジトリで使う

`/repo-setup` で作ったリポジトリには、ルール、コマンド、スクリプトが写されているので、そのまま使えます。

`/repo-setup` を使わずに作った既存のリポジトリでは、次を写してください。

| 写すもの | 用途 |
| --- | --- |
| `rules/` | `/rule-review` が当てるルール |
| `.claude/commands/` | コマンド |
| `scripts/` の `*.mjs`（`*.test.mjs` を除く） | Notion を読み書きするスクリプト |
| `reference/` | 見積の基準と Notion の構成 |
| `templates/PULL_REQUEST_TEMPLATE.md` | `.github/` に置く PR テンプレート |

あわせて、[templates/CLAUDE_template.md](templates/CLAUDE_template.md) を元にプロジェクトの `CLAUDE.md` を書き、`rules/` を参照させてください。

Claude Code 以外の AI（Codex など）では、`/` のコマンドが使えません。`.claude/commands/` の同じ名前のファイルを開き、その手順どおりに進めるよう AI に頼んでください。

## 困ったとき

| 症状 | 対処 |
| --- | --- |
| `NOTION_TOKEN が未設定` と出る | [準備](#準備)の手順 3 をやり直す。新しいターミナルで `echo $NOTION_ENV_FILE` が空なら、`source ~/.zshrc` を実行する |
| `404` と出て止まる | 自分の区分のトークンが届かないデータベースを使っている。インターン用では、クライアントとメンバーは使えない |
| `429` と出て待つ | 同時に使う人が多く、回数の上限に当たった。数回まで自動でやり直すので、そのまま待つ |
| `CI では実行しない` と出る | Notion のスクリプトは手元でだけ動かす |
| 見積や実績の入れ方で止まる | [start.md](start.md) の「つまずきやすいところ」を見る |

## ルールと参照資料

| 置き場所 | 中身 |
| --- | --- |
| [rules/README.md](rules/README.md) | ルールの一覧と、読む場面。ルールの正 |
| [aws/](aws/) | AWS の設計手順、統制、自動検証、例外の管理。入口は [aws/AGENTS.md](aws/AGENTS.md) |
| [reference/notion-workspace.md](reference/notion-workspace.md) | Notion のデータベース、列、選択肢、トークンの区分、既知の癖 |
| [reference/estimate-baseline.md](reference/estimate-baseline.md) | 見積の種別、数える単位、基準の値、改訂の記録 |
| [templates/](templates/) | PR と Issue のテンプレート、プロジェクトの README と CLAUDE.md の雛形 |

ルールは言語やフレームワークに依存しない内容にしています。言語ごとの書式や Lint の設定は、案件のリポジトリで決めてください。例外として、Notion のように社内で使い方をそろえるツールには、ツール名のルールを置いています。

## このリポジトリを直すとき

- `main` だけで運用し、変更はすべて Pull Request で行います。
- 変更の経緯は PR に書きます。改訂の記録は、PR の一覧とコミットの履歴で追います。
- 新しいルールは [rules/_template.md](rules/_template.md) をコピーして書き始めます。
- 年に 1 回、全ルールを見直し、使われていないルールは削除します。
- そのほかの決まりは、[CLAUDE.md](CLAUDE.md) の「このリポジトリ自体を直すとき」にあります。

テストは Node.js 20 以上で、依存を入れずに実行できます。Notion のトークンは要りません。

```bash
node --test scripts/
```

```text
automation_template/
├── README.md          # このファイル
├── start.md           # 案件資料から最初の PR までの手順。AI への指示の正
├── CLAUDE.md          # Claude Code が読む案内
├── AGENTS.md          # Codex など他の AI が読む案内。CLAUDE.md と同内容
├── rules/             # ルール本体。README.md がルール一覧の正
├── aws/               # AWS の設計手順、統制、自動検証、テンプレート
├── reference/         # 現状を写した一覧。変わったら直す
├── templates/         # コピーして使うファイル
├── .claude/commands/  # コマンド
└── scripts/
    ├── notion.mjs        # Notion を読み書きする CLI
    ├── notion-body.mjs   # 本文と Markdown の変換、節の範囲
    ├── notion-access.mjs # トークンの区分と、届く範囲の比べ方
    ├── notion-retry.mjs  # 混んでいて断られたときのやり直し
    └── *.test.mjs        # テスト
```
