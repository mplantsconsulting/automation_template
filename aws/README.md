# AWS アーキテクチャ設計標準

AWS の構成を、要件から検証と承認まで同じ手順で設計するための標準です。
特定のサービスを一律に採用するのではなく、確認事項、比較方法、必須統制、検証方法を揃えます。

この標準は [AWS Well-Architected Framework](https://docs.aws.amazon.com/wellarchitected/) の 6 本の柱を品質評価の基盤にし、要件の追跡、設計判断、例外、承認を加えます。

## 適用範囲

- 新しい AWS システムの設計
- 既存 AWS システムの大きな構成変更
- AWS リソースを含む IaC の作成とレビュー
- AWS の権限、公開範囲、データ保護、監視、費用に関する変更

軽微な設定変更でも、権限拡大、外部公開、データ削除・置換を含む場合は省略しません。

## 読む順序

読むファイルと順番は [AGENTS.md](AGENTS.md) にあります。ルートの `rules/` も適用します。
競合した場合は、案件固有の承認済み要件、`aws/`、ルートの共通ルールの順で確認し、競合を黙って解決しません。

## 設計の流れ

```text
入力資料
  ↓
要件・制約・仮定・不明事項
  ↓ Gate 1: 要件承認
論理アーキテクチャ
  ↓
AWS 構成候補の比較と ADR
  ↓ Gate 2: 設計承認
IaC と検証計画
  ↓
静的検査・テスト・差分・費用確認
  ↓ Gate 3: リリース承認
デプロイ
  ↓
ヘルスチェック・運用記録・継続検査
```

## 成果物

要件、論理構成、設計判断は、AWS に限らず案件の `docs/` に書く（雛形は automation_template の `templates/docs/`）。
ここには AWS 固有の成果物だけを置く。

| 成果物 | 目的 | 雛形 |
| --- | --- | --- |
| AWS 構成 | 物理構成、データフロー、権限、要件との対応を示す。案件の `docs/aws.md` に置く | [aws.md](templates/aws.md) |
| 統制ルール | 検証可能なルールを構造化する | [control.yaml](templates/control.yaml) |
| 例外 | 期限付きの例外と補完策を追跡する | [exception.yaml](templates/exception.yaml) |
| 検証報告 | 要件、統制、試験、未解決事項をまとめる | [validation-report.md](templates/validation-report.md) |
