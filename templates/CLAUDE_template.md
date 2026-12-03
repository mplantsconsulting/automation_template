# CLAUDE.md

<!--
プロジェクトのルートに置く。(記入) の箇所を埋め、コメントは記入後に削除する。
共通ルール(rules/)の内容はここに書き写さず、参照だけにする。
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

共通ルールは `rules/` 配下に従う。ファイルの一覧と読む場面は rules/README.md にある。特に次を必ず読む。

- rules/general.md
- rules/git.md
- rules/source.md
- rules/testing.md

ドキュメントを書くときは rules/docs.md、Notion を使うときは rules/notion.md、工数を見積もるときは rules/estimate.md、先方に質問や資料を求めるときは rules/client.md、PR をレビューするときは rules/review.md に従う。

このプロジェクト固有のルールは以下。

- (記入: 言語固有の Lint / Formatter 設定。例: ruff、eslint の設定ファイルの場所)
- (記入: フレームワーク固有の規約)
- (記入: 命名やディレクトリ構成で共通ルールに追加する点)

## 作業の進め方

- 変更前に関連するテストを実行し、変更後にも同じテストを通す。
- 1 つの PR には 1 つの目的だけを含める。
- 秘密情報(鍵、トークン、パスワード)をコードやログに書かない。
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
