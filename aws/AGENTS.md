# AGENTS.md

AWS アーキテクチャを設計、レビュー、実装するときの AI への指示です。
決まりは `aws/rules/` にあり、ここには読む順と手順の入口だけを書きます。

## 最初に読むもの

1. ルートの `rules/infra.md`
2. `aws/rules/requirements.md`
3. `aws/rules/architecture.md`
4. `aws/rules/engineering.md`
5. `aws/rules/automation.md`

AWS サービスの候補を検討するときだけ `aws/reference/service-selection.md` を読みます。
インフラの工数を見積もるときだけ `aws/reference/estimate-infra.md` を読みます。

## 守ること

- AWS 公式情報と現在のコード・設定が食い違う場合は、黙って一方を選ばず報告する。

## 実行手順

1. 要件を整理し、Gate 1 の承認を得る。[rules/requirements.md](rules/requirements.md)
2. 論理構成を作る。この段階で AWS サービスを固定しない。[rules/architecture.md](rules/architecture.md) の「設計の順序」
3. AWS 構成の候補を比べ、重要な判断を ADR にする。[rules/architecture.md](rules/architecture.md) の「サービス選定」「候補比較」「ADR」
4. セキュリティ、信頼性、性能、運用、費用を観点ごとにレビューし、Gate 2 の承認を得る。[rules/engineering.md](rules/engineering.md)、[rules/architecture.md](rules/architecture.md) の「Gate 2」
5. 承認済みの設計から IaC と検証を作る。[rules/automation.md](rules/automation.md) の「検証の分類」「検査」
6. 差分を示し、Gate 3 の承認を得てからデプロイする。[rules/automation.md](rules/automation.md) の「変更差分」「デプロイ承認」「Gate 3」
7. デプロイ後を確かめ、記録する。設計との差は残さず、直すか承認済みの例外にする。[rules/automation.md](rules/automation.md) の「検査」の「反映後」

## 出力の順序

1. 確定している要件
2. 仮定と制約
3. 未決事項
4. 論理構成
5. 候補比較と ADR
6. AWS 物理構成
7. リスクと統制
8. 検証計画
9. 承認が必要な事項

結論だけを出さず、要件から判断と検証まで辿れる形にします。
