# R01 v0.69 PR-A 進捗（2026-12-24 JST）

状態：ユーザーの停止条件により保留。実装コミット・下書きPR・マージ・公開なし。PR-B/C 未着手。

- 基点 main: `98d153d0d77644a7985e962b8db7b49cf984d114`（PR #21 公開後）
- 承認済み v0.68 head: `f78251d141f0f2196d63f64742445ecadadf32ae`。main との src/public/scripts 差分なし。
- 着手前：単体626件、ブラウザ567件（PWA52件を含む）、416課題・75動画（両配信パス）合格。
- Actions: [単体 51297013278](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51297013278)、[ブラウザ 51297013326](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51297013326)、[全教材 51297013301](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51297013301)、[補足 51297013629](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51297013629)（daily-cards 合格、learner-journey 不合格）。
- 本番確認: [51296859473](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51296859473) 合格済み。デプロイ [51296713905](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51296713905)。

## 12/24 再開前の切り分け
main の SHA は変わっていない。自動進行を on にするだけの診断を、基点と同じアプリの別検査ブランチ feature/r01-v069-baseline で実施した（診断コミット `d94f8a836636211cc2fc1689e5eaa4edffae86a7`）。アプリ初期値は変更していない。
[Actions 51472578992（run #2）](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51472578992):
- daily-cards: 合格
- learner-journey: 不合格。最初の自動進行検査を通過し、generatedMission(false) の中断した日次課題への復帰検査で失敗。
- 期待: `#task/el-missing-tiles?seed=1&view=check&daily=1`、実際: `#daily/start`（line 228、job 159065194227）。
- 遷移前の input が残っているため waitFor が早く解決した可能性があるが、原因未確定。ユーザーの「ほかにも原因があれば直さず報告」に従い、修正せず停止。

## 検査移しかえ対応表
|既存検査|承認済みの変更予定|状態|
|---|---|---|
|connect.test.ts: eight unique seeds（補助線・中学・高校の3件）|自力2図後の主ボタンは次課題/記録、2つ目で8図を重複なく完了、8図で第2ボタンなし、支援付きは4図まで進まない|承認済み・未実装|
|verify-learner-journey.mjs: 自動進行|検査だけ on にして既存確認を維持|別ブランチ診断のみ。別の失敗があり未採用|
|verify-learner-journey.mjs: 中断からの復帰|期待URL/seed/daily を維持。遷移待ちの不足か実装不具合か切り分けが必要|追加承認待ち|

変更ファイル：この進捗文書のみ（PR-Aブランチ）。仕様変更なし。PR-A テスト・画面写真・実機・児童・学習効果は未確認。
