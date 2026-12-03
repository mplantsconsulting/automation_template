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

Notion のトークンを小宮から受け取り、コピーしてから次を実行します。

```bash
git clone https://github.com/mplantsconsulting/automation_template.git
cd automation_template
printf 'NOTION_TOKEN=%s\n' "$(pbpaste)" > ~/.notion.env && chmod 600 ~/.notion.env
echo 'export NOTION_ENV_FILE=~/.notion.env' >> ~/.zshrc && source ~/.zshrc
node scripts/notion.mjs access-check   # 止まらなければ準備完了
```

## 使い方

初めての案件は、このリポジトリで Claude Code を起動し、「start.md を読んで」とだけ伝えてください。ルートの [start.md](start.md) に沿って、AI が資料の受け取りから最初の PR まで案内します。AI は Notion と GitHub へ書き込む前に、必ず内容を見せて承認を求めます。

中心は `/start` と `/inspect` です。

| コマンド | 使う場面 | 実行する場所 |
| --- | --- | --- |
| `/start <案件資料のパス>` | 案件資料から、Notion のプロジェクト、削減時間、親タスクと見積を、AI と 4 往復して作る | automation_template |
| `/inspect [PR 番号]` | PR を社内ルールに沿って漏れなくレビューする。読むだけで書き換えない。直すときは「解決して」と頼む | 案件のリポジトリ、automation_template |
| `/pr <TSK-000>` | タスクを実装して PR を出す。AI はマージしない | 案件のリポジトリ |
| `/done <TSK-000>` | マージしたタスクを閉じる。実績工数（待ち時間を除く）を聞かれる | 案件のリポジトリ |
| `/split <PJ-000>` | 親タスクを、PR 1 本ずつの子タスクに分ける | 案件のリポジトリ |
| `/repo <PJ-000> <名前>` | 案件のリポジトリを作り、ルールとコマンドを写す | automation_template |
| `/finish <PJ-000>` | プロジェクトを完了にし、削減時間を先方の回答で置き換える | 案件のリポジトリ |

各コマンドの手順は [.claude/commands/](.claude/commands/) にあります。Codex など `/` が使えない AI には、同じ名前のファイルを開いて進めるよう頼んでください。`/repo` を使わずに作ったリポジトリには、[`/repo` の手順](.claude/commands/repo.md)の「写すものを決める」の表にあるものを写してください。つまずいたときは、[start.md](start.md) の「つまずきやすいところ」を見てください。

## ルールと構成

| 置き場所 | 中身 |
| --- | --- |
| [start.md](start.md) | 案件資料から最初の PR までの手順 |
| [rules/README.md](rules/README.md) | ルールの一覧と読む場面 |
| [aws/](aws/) | AWS の設計手順と統制。入口は [aws/AGENTS.md](aws/AGENTS.md) |
| [reference/](reference/) | Notion の構成、見積の基準 |
| [templates/](templates/) | PR と Issue のテンプレート、README と CLAUDE.md の雛形、設計文書（`docs/`）の雛形 |
| [.claude/commands/](.claude/commands/) | コマンドの手順 |
| [scripts/](scripts/) | Notion を読み書きする CLI とテスト |

## このリポジトリを直すとき

決まりは [CLAUDE.md](CLAUDE.md) の「このリポジトリ自体を直すとき」にあります。

## テスト

```bash
node --test scripts/   # Node.js 20 以上。依存もトークンも要らない
```

