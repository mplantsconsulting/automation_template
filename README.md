# automation_template

案件を同じ進め方で回すための、Claude Code のコマンドと社内ルールです。Claude Code のプラグイン `ccg` として配ります。中心は、案件資料から Notion のプロジェクトと見積を作る `/ccg:start` と、PR を社内ルールに沿ってレビューする `/ccg:review` です。

問い合わせは小宮まで。

## 準備

| 要るもの | 確かめ方 |
| --- | --- |
| [Claude Code](https://code.claude.com/docs/en/overview) | `claude --version` |
| Node.js 20 以上 | `node --version` |
| [GitHub CLI](https://cli.github.com/)（`mplantsconsulting` の組織に入っていること） | `gh auth status` |

Notion のトークンを小宮から受け取り、コピーしてから次を実行します。手順は macOS の zsh を前提にしています（`pbpaste`、`~/.zshrc`）。ほかの環境では、同じ中身のファイルを作り、シェルの設定で `NOTION_ENV_FILE` を指してください。

```bash
git clone https://github.com/mplantsconsulting/automation_template.git
cd automation_template
printf 'NOTION_TOKEN=%s\n' "$(pbpaste)" > ~/.notion.env && chmod 600 ~/.notion.env
echo 'export NOTION_ENV_FILE=~/.notion.env' >> ~/.zshrc && source ~/.zshrc
node scripts/notion.mjs access-check   # エラーが出なければ Notion の準備は完了。警告は小宮に伝える
gh auth setup-git                      # プラグインを裏で自動更新するのに要る。忘れると、古い版のまま黙って動く
```

続けて、Claude Code の入力欄（ターミナルではない）で次を打ち、プラグイン `ccg` を入れます。

```text
/plugin marketplace add mplantsconsulting/automation_template
/plugin install ccg@ccg
```

最後に `/plugin` を開き、Marketplaces の `ccg` で自動更新（auto-update）を有効にします。これで、このリポジトリの `main` にマージされた変更が、次の起動から届きます。すぐ取り込みたいときは `/plugin marketplace update ccg` を打ちます。

### 会話の履歴の保存期間

`/ccg:done` と `/ccg:finish` は、Claude Code の会話の履歴（`~/.claude/projects/`）から、タスクの PR のブランチで作業した時間を出し、実績工数の候補にします。会話の間が 30 分を超えた時間は数えません。出すのは時間だけで、会話の中身は出しません。

履歴は既定で 30 日で消えます。1 か月を超える案件を担当するときは、`~/.claude/settings.json` に `"cleanupPeriodDays": 180` のように入れて延ばしてください。

### 環境変数

| 名前 | 中身 |
| --- | --- |
| `NOTION_ENV_FILE` | トークンを書いたファイルの場所。上の手順で `~/.notion.env` を指す |
| `NOTION_TOKEN` | トークンそのもの。入っていれば `NOTION_ENV_FILE` より先に使う。トークンは `NOTION_TOKEN`、`NOTION_ENV_FILE`、今いるフォルダの `.env` の順に探す |
| `NOTION_ME` | 自分の Notion の氏名。コマンドの `me` はこの名前で探す。無ければ `git config user.name` を使う |
| `NOTION_VERIFY_DELAY_MS` | 作った直後に値を確かめるまでの待ち時間（ミリ秒）。既定は 0。Notion のオートメーションが優先度を上書きするのを防ぎたいときだけ `8000` などにする |

### トークンの扱い

- トークンは人に渡さず、ログにも CI にも出さない。`notion.mjs` は CI では動かない。
- トークンは区分（リーダー用、社員用、インターン用）ごとに配る。どの区分でも、つないだデータベースの売上や契約単価の列まで読める。区分と届く範囲は [reference/notion-workspace.md](reference/notion-workspace.md) の「API のインテグレーション」にある。
- Notion での編集者は、人ではなくインテグレーションの名前になる。

## 使い方

初めての案件は、Claude Code を起動して `/ccg:start` と打ってください。資料がある、口頭で説明する、Notion に既にある、のどれから始めるかを聞かれます。次に何をすればよいか迷ったら `/ccg:next` と打てば、今のリポジトリと Notion を見て次のコマンドを選び、そのまま進めます。

AI は Notion と GitHub へ書き込む前に、内容を見せて承認を求めます。例外は、番号を付けて呼んだ `/ccg:pr TSK-000` です。番号を付けたこと自体を着手の承認とみなし、確かめずにタスクを進行中にして、実装、push、PR の作成まで進めます。マージはしません。

番号（`PJ-000`、`TSK-000`）は省けます。今いるリポジトリに紐付いたプロジェクト、今のブランチの PR、自分の担当のタスクから推し量り、確認の中で示します。違うときや、別のものを扱うときだけ番号を付けてください。推し量れるのは、今いるリポジトリの `origin` が GitHub にあり、Notion の 🗂 リポジトリにその行があって、プロジェクトが紐付いているときだけです（`/ccg:start` で作ったリポジトリなら紐付いています）。それ以外では番号を聞かれます。

### コマンド一覧

Claude Code の入力欄に、そのまま貼って使えます。案件の流れの順に並べています。`[ ]` の引数は省けます。省くと、AI が推し量って確認の中で示します。

#### 迷ったとき：次にすることを選んで進める

```text
/ccg:next
```

今のリポジトリ、ブランチ、Notion を見て、下のどれを打つかを選び、そのまま進めます。自分では何も書き込みません。

#### 途中で要件が増えたとき

```text
/ccg:add
```

増えた要件を、ファイル、貼り付け、口頭のどれかで渡すと、今の親タスクと照らして「範囲内」「親の範囲を広げる」「親を足す」に振り分け、見積と一緒に Notion に反映します。確認は 1 回だけで、聞くのは資料から分からないことだけです。

#### ルールより前に作ったプロジェクトを整えるとき

```text
/ccg:arrange
```

既存のプロジェクトを、このルール集の形に整えます。番号の無いタスクに番号を振り、作業を機能のまとまりごとの親タスクにまとめ、子に入った見積を親へ移し、親とプロジェクトの本文を決まった見出しで書き直します。見積と実績の値は入れ先を移すだけで、作り直しません。書き直す本文は、先に子ページ「整形前の本文」に残します。確認は 1 回だけです。プロジェクトを指定するときは `/ccg:arrange PJ-000` です。

#### スライドを作る、レビューする

```text
/ccg:slide
```

作るかレビューするかを聞かれます。作るときは、誰に見せるか、一番伝えたいこと、材料だけを答えれば、CCG の資料の形（[rules/slides.md](rules/slides.md)）で作り、画像にして崩れや言葉を確かめてから渡します。レビューするときは、最近のスライドから候補を探して示すので、番号を選ぶだけです。

#### 1. 案件を始める

```text
/ccg:start
```

資料がある、口頭で説明する、Notion に既にある、のどれから始めるかを聞かれます。AI と 4 往復して、Notion のプロジェクト（要件の概要、工数、マイルストーン）、削減時間、親タスクと見積、子タスクの案を作ります。コードを書く案件なら、最後に案件のリポジトリも作って Notion に紐付けます（作らない、先方のリポジトリを紐付ける、も選べます）。資料のパスを付けて `/ccg:start docs/requirements.md` としても構いません。

#### 2. 親タスクを子タスクに分ける

```text
/ccg:split
```

着手する親タスクの子タスクの案を見直し、PR 1 本ずつの子タスクとして Notion に作ります。親を指定するときは `/ccg:split TSK-000` です。

#### 3. 実装して PR を出す

```text
/ccg:pr
```

子タスクを実装し、PR を出してタスクへ紐付けます。AI はマージしません。番号を省くと、着手するタスクを確かめてから進めます。番号を付けた `/ccg:pr TSK-000` は確かめずに進めます。

#### 4. PR をレビューする

```text
/ccg:review
```

今のブランチの PR を、社内ルールに沿ってレビューします。11 の観点（目的と範囲、正しさ、セキュリティ、互換性、性能、運用、テストなど）をすべて見て、変えたファイルもすべて読み、見た範囲を観点ごととファイルごとの表で示します。読むだけで書き換えません。直すときは「解決して」、PR に書き込むときは「PR に書いて」と頼みます。ほかの PR は `/ccg:review 12` のように番号を付けます。

#### 5. マージしたタスクを閉じる

```text
/ccg:done
```

マージは自分で行い、その後に打ちます。実績工数（待ち時間を除く）を聞かれ、タスクを完了にして親の現在地を直します。タスクを指定するときは `/ccg:done TSK-000` です。

#### 6. 先方に渡す前に確かめる

```text
/ccg:deliver
```

作ったものを先方に渡す前の最後の確認です。要件がそろっているか、想定されるエラーに対処しているか、文書に社内の言葉や人の名前が残っていないか、秘密情報や社内だけのファイル（`CLAUDE.md`、`.claude/` など）が混ざっていないか、手順どおりに動くかなどを、10 の観点で確かめ、渡してよいかを判定します。直すことはせず、何も送りません。タグを付けた版を確かめるときは `/ccg:deliver v1.0.0` のように付けます。

#### 7. プロジェクトを完了にする

```text
/ccg:finish
```

すべてのタスクを閉じたら打ちます。見積と実績の差をまとめ、削減時間を先方の回答で置き換えます。回答が後から届いたら、もう一度打ちます。プロジェクトを指定するときは `/ccg:finish PJ-000` です。

### 各コマンドが書き込むもの

書いていないコマンドと場面では、読むだけです。

| コマンド | Notion | GitHub と手元 | 承認を取る場面 |
| --- | --- | --- | --- |
| `/ccg:next` | なし | なし | 書き込まない。選んだコマンドの承認に従う |
| `/ccg:start` | プロジェクト（項目、本文、削減時間）、案件資料の子ページ、親タスク（見積、本文）、予想開発時間。リポジトリを作るか紐付けるときは 🗂 リポジトリの行 | リポジトリを作るときだけ、private で作り、`dev` を既定のブランチにする。手元の `../<名前>` に雛形を写して最初のコミットを `main` へ push する | 往復 2 と 4 |
| `/ccg:add` | 親タスク（見積、本文）、親の範囲と見積、親の本文（目的、見積、進め方、子タスク、決定事項と未決事項）、子タスクの行か案、予想開発時間、プロジェクトの本文（見積、要件の概要）。業務が増えるときだけ削減時間と「削減時間の見積」 | なし | 書き込む前に 1 回 |
| `/ccg:arrange` | タスクの名前、親子、見積と実績の入れ先、ステータス。まとめる親タスクの作成。着手前の親の下にあった子の行（ゴミ箱へ移し、親の本文の箇条書きに戻す）。親とプロジェクトの本文、整形前の本文の子ページ、予想開発時間。列が空か本文と食い違うときだけ削減時間 | なし | 書き込む前に 1 回 |
| `/ccg:slide` | なし | 作るときは、スライドと作るコードを案件のリポジトリの `docs/slides/`（無ければ材料と同じフォルダ）に置く。レビューでは頼まれたときだけ直す | 作るときは書く前に確かめず、出来上がりを見せる。レビューで直すときは 1 回 |
| `/ccg:split` | 子タスクの行、親のステータス（進行中）と本文。見積を直すと親の見積、予想開発時間、プロジェクトの本文の「見積」 | なし | 子を作る前に 1 回 |
| `/ccg:pr` | タスクのステータス（進行中、レビュー）、担当者、PR のリンク、親の本文（子タスク、現在地） | 作業ブランチ、コミット、push、PR | 番号を省いたときだけ、着手の前に 1 回 |
| `/ccg:review` | なし | 頼まれたときだけ、PR にレビューを投稿する | 投稿する前に 1 回 |
| `/ccg:deliver` | なし | なし（テストなどを実行するときは確認が出る） | 書き込まない |
| `/ccg:done` | タスクのステータス（完了）と実績工数、親のステータスと本文（現在地、見積） | なし | 書き込む前に 1 回。実績工数は会話の履歴から出した候補を示して聞く |
| `/ccg:finish` | プロジェクトのステータス（完了）と完了日、本文の「削減時間の見積」、削減時間の列。差の理由を聞いたら親タスクの本文の「見積」。実績を直すと言われたらタスクの実績工数 | なし | 書き込む前に 1 回。タスクごとの実績と会話の履歴から出した時間を並べて示す |

コマンドが中で使う Notion の CLI は `scripts/notion.mjs` です。引数なしで `node scripts/notion.mjs` を実行すると、使えるサブコマンドの一覧が出ます。

ルール、コマンド、Notion の CLI は案件のリポジトリに写しません。案件のリポジトリで Claude Code を起動すると、プラグインが会話の始めにルールの場所を伝えます。伝えるのは、`.claude/settings.json` で `ccg@ccg` を有効にしたリポジトリ（`/ccg:start` で作ったもの）だけです。

各コマンドの手順は [skills/](skills/) の `<名前>/SKILL.md` にあります。Codex など `/` が使えない AI には、automation_template を手元に clone し、同じ名前のファイルを開いて進めるよう頼んでください。ファイルの中の `${CLAUDE_PLUGIN_ROOT}` は、clone した automation_template の場所と読み替えます。`/ccg:start` を使わずに作ったリポジトリや、先方から渡されたリポジトリには、[templates/claude-settings.json](templates/claude-settings.json) を `.claude/settings.json` として入れてください。ルールを写していた頃のリポジトリは、下の「ルールを写していたリポジトリを移す」に沿って移します。つまずいたときは、[start.md](start.md) の「つまずきやすいところ」を見てください。

## ルールを写していたリポジトリを移す

以前の `/repo` は、ルール、コマンド、`notion.mjs` を案件のリポジトリに写していました。写したものは automation_template を直しても届かないので、プラグインから読む形に移します。Claude Code に「automation_template の README の『ルールを写していたリポジトリを移す』に沿って移して」と頼めば、この手順で進みます。

1. `dev` から作業ブランチを切る。
2. automation_template から写したファイルだけを `git rm` で消す。対象は `rules/`、`reference/`、`aws/`（写していれば）の中身と、`.claude/commands/` と `scripts/` のうち automation_template と同じ名前のファイル（`scripts/` では `notion*.mjs`）。最初のコミット（`chore: 共通ルールとテンプレートを取り込む` など）で入ったものかを `git log --diff-filter=A` で確かめる。案件で足したファイルが残っていれば消さず、利用者に聞く。
3. [templates/claude-settings.json](templates/claude-settings.json) を `.claude/settings.json` として置く。既に `.claude/settings.json` があれば、`extraKnownMarketplaces` と `enabledPlugins` を書き足す。
4. CLAUDE.md と README の、消したファイルを指す記述を直す。README に `notion.mjs` の環境変数やエラーへの対処を書き写していれば、automation_template の README へのリンクに置き換える。CLAUDE.md の「コーディングルール」の冒頭は [templates/CLAUDE_template.md](templates/CLAUDE_template.md) の同じ節に合わせる。コマンド名は `/ccg:pr` のように直す。
5. `.github/PULL_REQUEST_TEMPLATE.md` と `.github/ISSUE_TEMPLATE/` を、[templates/](templates/) の今の版（`PULL_REQUEST_TEMPLATE.md`、`ISSUE_TEMPLATE/`）に入れ替える。写した頃の版は、消したルールを指していて、形も今の `rules/git.md` と違う。案件で足した項目があれば、入れ替えた後に足し直す。
6. 案件の `.env` にトークンを置く前提の記述（`.env.sample` など）があれば、この README の「準備」（`NOTION_ENV_FILE`）に寄せる。
7. そのリポジトリで Claude Code を起動し、会話の始めに「社内ルール（プラグイン ccg）」の案内が届くことを確かめる。
8. `dev` へ PR を出す。

## ルールと構成

| 置き場所 | 中身 |
| --- | --- |
| [CLAUDE.md](CLAUDE.md)、[AGENTS.md](AGENTS.md) | このリポジトリで AI が守ること（同じ中身） |
| [start.md](start.md) | 案件資料から最初の PR までの手順 |
| [rules/README.md](rules/README.md) | ルールの一覧と読む場面 |
| [aws/](aws/) | AWS の設計手順と統制。入口は [aws/AGENTS.md](aws/AGENTS.md) |
| [reference/](reference/) | Notion の構成、見積の基準、社内の言葉、スライドのデザイン |
| [templates/](templates/) | PR と Issue のテンプレート、README と CLAUDE.md の雛形、設計文書（`docs/`）の雛形、スライドのテンプレート |
| [skills/](skills/) | コマンドの手順 |
| [.claude-plugin/](.claude-plugin/)、[hooks/](hooks/) | プラグイン `ccg` の設定と、会話の始めにルールの場所を伝えるフック |
| [scripts/](scripts/) | Notion を読み書きする CLI、会話の履歴から作業時間を出す CLI（`worklog.mjs`）、会話の始めのフック、テスト |
| [.github/](.github/) | このリポジトリの CI（テスト） |

## このリポジトリを直すとき

決まりは [CLAUDE.md](CLAUDE.md) の「このリポジトリ自体を直すとき」にあります。

## テスト

```bash
node --test scripts/   # Node.js 20 以上。依存もトークンも要らない
```

PR と `main` への push では、同じテストを GitHub Actions（[.github/workflows/ci.yml](.github/workflows/ci.yml)）で回します。

