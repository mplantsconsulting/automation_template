# automation_template

案件を同じ進め方で回すための、Claude Code のコマンドと社内ルールです。
中心は次の 2 つです。

| コマンド | できること |
| --- | --- |
| `/start` | 案件資料から、Notion のプロジェクト、削減時間、親タスクと見積を、AI と 4 往復して作る |
| `/inspect` | PR を社内ルールに沿って漏れなくレビューし、見た範囲を表で示す |

問い合わせは小宮まで。

## 準備

| 要るもの | 確かめ方 |
| --- | --- |
| [Claude Code](https://code.claude.com/docs/en/overview) | `claude --version` |
| Node.js 20 以上 | `node --version` |
| [GitHub CLI](https://cli.github.com/)（`mplantsconsulting` の組織に入っていること） | `gh auth status` |

Notion のトークンは区分ごとに分けています。自分の区分のトークンを小宮から受け取ってください。届くデータベースは [reference/notion-workspace.md](reference/notion-workspace.md) にあります。

| 区分 | `--role` | 使えないコマンド |
| --- | --- | --- |
| リーダー | `leader` | なし |
| 社員 | `staff` | なし |
| インターン | `intern` | `/start` |

トークンをコピーしてから、次を実行します。トークンは人に渡さず、チャットやログに貼らないでください。

```bash
git clone https://github.com/mplantsconsulting/automation_template.git
cd automation_template
printf 'NOTION_TOKEN=%s\n' "$(pbpaste)" > ~/.notion.env && chmod 600 ~/.notion.env
echo 'export NOTION_ENV_FILE=~/.notion.env' >> ~/.zshrc && source ~/.zshrc
node scripts/notion.mjs access-check --role <区分>   # エラーで止まらなければ準備完了
```

## 使い方

初めての案件は、このリポジトリで Claude Code を起動し、「start.md を読んで」とだけ伝えてください。ルートの [start.md](start.md) に沿って、AI が資料の受け取りから最初の PR まで案内します。AI は Notion と GitHub へ書き込む前に、必ず内容を見せて承認を求めます。

### `/start <案件資料のパス>`

| 往復 | あなたがすること | Notion への書き込み |
| --- | --- | --- |
| 1. 要件の理解 | AI のまとめを直し、足りない数（月の回数、1 回の時間など）に答える | なし |
| 2. プロジェクトと削減時間 | 項目と削減時間の内訳を承認する | プロジェクト、削減時間 |
| 3. 親タスクと目的 | 親の分け方と、範囲（何を、いくつ）を決める | なし |
| 4. 見積 | 親ごとの見積を承認する | 親タスク、見積 |

案件資料には、規模とスコープ外を数で書いてください。空だと見積が少なく出ます。先方には「85% の値」を伝えます。決まりは [rules/estimate.md](rules/estimate.md) にあります。

### `/inspect [PR 番号]`

読むだけで、コードもコメントも書き換えません。変えたファイルごとに当てるルールを選び、正しさ、エラーと境界、セキュリティ、テスト、重複とずれ、消えたもの、読みやすさを必ず見ます。指摘には重さ（必須、提案、もともと）と根拠のルールが付き、最後に見た範囲の表が付きます。直すときは「解決して」と頼んでください。決まりは [rules/review.md](rules/review.md) にあります。

### そのほかのコマンド

| コマンド | 使う場面 | 実行する場所 |
| --- | --- | --- |
| `/pr <TSK-000>` | タスクを実装して PR を出す。AI はマージしない | 案件のリポジトリ |
| `/done <TSK-000>` | マージしたタスクを閉じる。実績工数（待ち時間を除く）を聞かれる | 案件のリポジトリ |
| `/split <PJ-000>` | 親タスクを、PR 1 本ずつの子タスクに分ける | 案件のリポジトリ |
| `/repo <PJ-000> <名前>` | 案件のリポジトリを作り、ルールとコマンドを写す | automation_template |
| `/finish <PJ-000>` | プロジェクトを完了にし、削減時間を先方の回答で置き換える | 案件のリポジトリ |

各コマンドの手順は [.claude/commands/](.claude/commands/) にあります。Codex など `/` が使えない AI には、同じ名前のファイルを開いて進めるよう頼んでください。

`/repo` を使わずに作ったリポジトリでは、`rules/`、`reference/`、`.claude/commands/`、`scripts/` の `*.mjs` を写してください。

つまずいたときは、[start.md](start.md) の「つまずきやすいところ」を見てください。

## ルールと参照資料

| 置き場所 | 中身 |
| --- | --- |
| [rules/README.md](rules/README.md) | ルールの一覧と読む場面 |
| [aws/](aws/) | AWS の設計手順と統制。入口は [aws/AGENTS.md](aws/AGENTS.md) |
| [reference/](reference/) | Notion の構成、見積の基準 |
| [templates/](templates/) | PR と Issue のテンプレート、README と CLAUDE.md の雛形 |

## このリポジトリを直すとき

`main` だけで運用し、変更はすべて PR で行います。年に 1 回すべてのルールを見直し、使われていないものは消します。決まりは [CLAUDE.md](CLAUDE.md) の「このリポジトリ自体を直すとき」にあります。

## テスト

```bash
node --test scripts/   # Node.js 20 以上。依存もトークンも要らない
```

## ディレクトリ構成

```text
automation_template/
├── start.md           # 案件資料から最初の PR までの手順
├── CLAUDE.md          # AI への案内。AGENTS.md も同じ内容
├── rules/             # ルール本体
├── aws/               # AWS の設計手順と統制
├── reference/         # 現状を写した一覧
├── templates/         # コピーして使うファイル
├── .claude/commands/  # コマンド
└── scripts/           # Notion を読み書きする CLI とテスト
```
