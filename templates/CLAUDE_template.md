# CLAUDE.md

<!--
プロジェクトのルートに置く。(記入) の箇所を埋め、コメントは記入後に削除する。
共通ルールはプラグイン ccg で配る。ここには書き写さない。
-->

## プロジェクト概要

(記入: 何をするプロジェクトか、主要な技術スタックを 2〜3 行で書く)

## よく使うコマンド

```bash
(記入: セットアップ)
(記入: 実行)
(記入: テスト)
(記入: Lint / Formatter)
```

## コーディングルール

共通ルールに従う。共通ルールはプラグイン ccg の中にあり、このリポジトリには写していない。

- Claude Code：会話の始めに、プラグインがルールの場所を伝える。届かなければ、automation_template の README の「準備」でプラグインを入れる。
- ほかの AI（Codex など）：automation_template を手元に clone し、その `rules/README.md` から読む。コマンドの手順（`skills/<名前>/SKILL.md`）の中の `${CLAUDE_PLUGIN_ROOT}` は、clone した場所と読み替える。

このプロジェクト固有のルールは以下。

- (記入: 言語固有の Lint / Formatter 設定。例: ruff、eslint の設定ファイルの場所)
- (記入: フレームワーク固有の規約)
- (記入: 命名やディレクトリ構成で共通ルールに追加する点)

## 作業の進め方

- (記入: プロジェクト固有の手順。例: マイグレーションの作り方)

## 触ってはいけない場所

<!-- 自動生成物、外部から同期されるファイル、変更に承認が必要な領域を書く。 -->

- (記入: 例: `src/generated/` は自動生成のため直接編集しない)
- (記入: 例: `infra/` の変更はインフラ担当の承認を得る)

## 参考ドキュメント

- README: [README.md](README.md)。文書の一覧は「ドキュメント」の節にある
- 要件と用語: [docs/product.md](docs/product.md)、[docs/quality.md](docs/quality.md)
- 設計判断: [docs/decisions/](docs/decisions/README.md)。設計を変えるときは先に読み、判断を変えるなら ADR を足す
- 引き継ぎ資料: [HANDOVER.md](HANDOVER.md)（作ったら置き、無ければ行を消す）
