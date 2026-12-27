# R01 v0.69 PR-A 進捗（2026-12-24 JST）

状態：PR-A 実装・コード検証完了。下書きPR作成まで。マージ・公開なし、PR-B/C 未着手。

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

## 検査移しかえ対応表（再開前の履歴）
|既存検査|承認済みの変更予定|状態|
|---|---|---|
|connect.test.ts: eight unique seeds（補助線・中学・高校の3件）|自力2図後の主ボタンは次課題/記録、2つ目で8図を重複なく完了、8図で第2ボタンなし、支援付きは4図まで進まない|承認済み・未実装|
|verify-learner-journey.mjs: 自動進行|検査だけ on にして既存確認を維持|別ブランチ診断のみ。別の失敗があり未採用|
|verify-learner-journey.mjs: 中断からの復帰|期待URL/seed/daily を維持。遷移待ちの不足か実装不具合か切り分けが必要|追加承認待ち|

再開前の変更ファイル：この進捗文書のみ（PR-Aブランチ）。仕様変更なし。PR-A テスト・画面写真・実機・児童・学習効果は未確認。

## 12/24 再開・PR-A 実装
- 再開承認後、基点 main は変わっていない。
- アプリを変更せず、診断ブランチで自動進行 on と URL 遷移待ちだけを適用。Actions [51490780091 (#3)](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51490780091) は daily-cards / learner-journey とも合格。診断ブランチと診断ワークフローは本ブランチに取り込まない。
- A1: 自力2図または min(4, 全図数) の成功で先へ。残図は第2ボタン。ready の次候補を飛ばす。
- A2: 正解パネルと教材内の次ボタンを共通の進み先・文言へ統一。再レンダリング時にも反映。再開で解除。
- A3: 小学校・補助線・中学・高校の図をパネルに隠れない位置へ寄せ、広い画面では右下22rem。焦点を維持。
- A4: 直方体の発見文を指定文へ変更。3つは数字＋ひらがな、辺はへん。
- A5: 世代印保存失敗時にも削除を試み、空きができたら世代印を再保存。別タブの世代更新があれば中止。
- 変更ファイル: src/portal/{next-step.ts,next-challenge.ts,clear-notice.ts,clear-notice.css,r01-topic-history.ts,connect.test.ts}, src/main.ts, scripts/{verify-learner-journey.mjs,verify-r01-v069a.mjs}, .github/workflows/r01-release-browser.yml, 本進捗文書。

### 承認済み検査の対応（実装版）
|旧検査|新検査|理由|
|---|---|---|
|connect.test.ts: eight unique seeds（補助線・中学・高校3件）|各8図重複なし・自力2図から主ボタンで次課題/記録、第2ボタンで残図、8図で第2なし、支援付き4図までは進まない|承認された ready に合わせ、従来の検査も維持|
|verify-learner-journey.mjs: dailyJourney, standalone|自動進行 on を検査内で明示|自動進行・停止・Back後のタイマー検査を維持。アプリ初期値は off のまま|
|verify-learner-journey.mjs: generatedMission|日次復帰時に #daily/start を離れ daily=1 が付くまで URL を待つ。既存の完全一致 assert は変更なし|遷移前 DOM の waitFor が早期解決する可能性を除く。固定秒数なし|
|追加|19課題38/75問、ready 飛ばし、補助線・中学・高校の実操作、5幅・図の可視性・リンク・リセット失敗検査|回帰検査を追加。通常CIで補足検査も実行|
 
仕様変更: なし。世代印が永続的に保存できない場合は削除を試みるが、新しい永続世代は確立できない（端末の保存拒否による制約）。実機・児童・学習効果は未確認。テスト実行結果・証拠は以下のとおり。

## PR-A 最終検査（2026-12-24 JST）
- 検証済みコード先端: `331673d1482c4f6fa1b8fb6398e939fbfd3a9768`。これ以降は本進捗文書のみの追記。
- [Prototype checks #410 / 51494095248](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51494095248): 77ファイル・632件（基準626件）、ビルド・依存監査合格。
- [R01 release browser checks #94 / 51494095236](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51494095236): 全ジョブ成功。既存567件（PWA52・一般76・ホーム26・テーマ397・ヒーロー16）を維持、PR-A追加55件で合計622件。daily-cards と learner-journey も合格（learner job 159136733749）。診断時の成功は上記 #3。
- [R01 full catalog #37 / 51494095259](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51494095259): root/nested とも416課題・75動画・18 MP4 セット、strict-audit 合格。
- 初回コンパイルの閉じ括弧不足を修正（51492002546等）。次回は既存検査と補足検査成功、追加デスクトップのパネル幅だけ不合格（51492180078）。CSSの優先順位・幅上限と計測の実際のルートrem換算を修正、補足検査を同じ正式ワークフローの独立ジョブに分離。#94 ですべて成功。
- 320×640、390×844、768×1024、820×1180、1366×768。各幅で小学校4・中学4・補助線1・高校1の図表示と進むボタンの一致、再挑戦・中学の次課題を確認。追加検査の横はみ出し0、コンソールエラー0、パネル最大22rem（広い画面）、高さ50%以下、ボタン48px以上・フォーカス・Enter/Escape 合格。390の直方体・820の小学校・1366の中学の画面写真を目視し、3つの表記、辺のふりがな「へん」、図とパネルを確認。
- 画面写真: [追加検査成果物（390・820・1366px、33枚および計測JSON）](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51494095236/artifacts/17730711418) ／ [既存回帰の画面写真・ログ](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51494095236/artifacts/17730169684)。写真はリポジトリに保存しない。PR本文に成果物へのリンクを付記。
- 仕様から変えた点：なし（承認済みのテスト移しかえと待ち修正のみ）。実機・児童・学習効果は未確認。PR-Aのマージと公開、PR-B/Cは承認待ち。

## PR-B ホーム（2026-12-25 JST）

- 基点 main: `373041ae48981c86fd47e2e1db776477bf43946d`。PR #22 の承認 SHA `bb5090f04805974c902a7fc2cd13c43bbe45650b` との src/public/scripts 差分は空。本番の PR-A 確認済み。
- 着手前の検査：単体632件、ブラウザ622件（PWA52、一般76、ホーム26、テーマ397、ヒーロー16、PR-A55）、416課題・75動画（root/nested）、daily-cards と learner-journey 合格（PR-A先端の release browser #95）。
- ブランチ: feature/r01-v069b-home。PR-Cは未着手。
- 実装：初回／再訪のホーム順序、4つの入口、#indexへの旧教材一覧・設定・復習・プリント工房・つみきのひみつの移動。#check の9テーマに従来のホームの履歴と説明を統合。基礎の記録更新・フォーカスと戻り先、動画の再生条件、日次の計画、既存の保存キーと記録形式は維持。
- 変更ファイル: src/main.ts、src/portal/{home.ts,home-cards.ts,home-cards.test.ts,home-design.css,home-hero.ts,r01-guide.ts}、scripts/{verify-r01-home.mjs,verify-r01-hero.mjs,verify-r01-start.mjs,verify-r01-pwa.mjs,verify-r01-release-browser.mjs,verify-r01-full-catalog.mjs}、本進捗文書。

### 検査の移しかえ対応（PR-B）
|旧検査|新検査|理由|
|---|---|---|
|home-cards.test.ts: ホーム全12活動、動画、復習リンク|#index の全12活動・動画・復習、ホームと一覧のふりがな|移動先でも同じ確認。件数維持|
|verify-r01-home.mjs: ホーム9テーマ・履歴・推薦・保護者入口|#check の9テーマ・履歴・推薦・保護者入口、ホーム→#check→詳細→ホーム|図、履歴のクロスタブ更新、リセット、端末保存、フォーカスの検査を維持|
|verify-r01-home.mjs: ホーム12教材・設定|#index の12教材・設定、再読込・保存・明示適用・リセット|同じ確認を新しい場所へ|
|verify-r01-hero.mjs: 主ボタンが同ページの見出しにスクロール|主入口が1回の操作で #check に遷移、見出しフォーカス・9テーマ・記録不変・戻りを確認|ユーザー追加承認済み|
|verify-r01-hero.mjs: ホーム設定による再マウント|#index の設定適用→ホームへ戻り、古い動画停止・破棄、イベント1回・保存不変|ユーザー追加承認済み|
|verify-r01-hero.mjs: ホーム直後に再生、画面末尾で画面外|動画をスクロール表示して再生、先頭に戻し画面外で停止、従来の再生・停止・ソース切替・障害・オフライン検査|指定順序に伴う移動。オフラインの再遷移完了待ちも追加|
|verify-r01-pwa.mjs / verify-r01-release-browser.mjs: ホーム9テーマ入口|ホーム4入口→#check 9テーマ、全既存往復・オフライン・復元を維持|新配置。件数維持|
|verify-r01-start.mjs: ホーム紙の復習、つみきのひみつ、基礎履歴、未公開ワークブック確認|#index の復習・秘密、#check の基礎履歴、ホームの新入口で描画完了待ち|既存の住所・採点・データ・確認内容維持|
|verify-r01-full-catalog.mjs: ホーム描画完了待ち|新ホーム入口の描画完了待ち|全416課題・75動画の検査は変更なし|
|追加12件|390/820/1366の初回・再訪×両配信パス: 正確な順番、4入口、最初の画面の切る/つづき/はじめる、初回3画面・18操作以下、キーボード、全教材一覧、画面写真|既存件数に追加。デスクトップでは常時表示のもくじを利用する|

- 画面写真：release browser 成果物の home/*-v069b-*.png（390、820、1366幅、初回・再訪・一覧、両配信パス）。リポジトリには入れない。
- 仕様から変えた点：なし（指定の移動と承認済み検査変更のみ）。新規保存キー・データ移行なし。実機・児童・学習効果は未確認。
- 検査状況：単体632件、ビルド、ヒーロー16件はローカルで合格。全回帰とActionsの最終結果は追記する。

### PR-B 初回 CI と追加の移しかえ
- コード先端 `2e33721ecd180fb0f4da01c24c25d6e6f8688ed1`: [Prototype #415](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51771672943) 合格、[全教材 #40](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51771672961) 合格（両パス416課題/75動画）。[ブラウザ #97](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51771673000) は PWA、一般、ホーム38件合格。テーマ検査で recommendationRouteSuite が旧ホームの推薦を待つため失敗。推薦表示の新位置 #check に遷移してから従来の source/target、実レッスン、履歴不変、戻り先を確認する（既存の移しかえに該当）。
- 同 #97 の learner: daily-cards と learner-journey は合格、変更していない PR-A の verify-r01-v069a.mjs で820px el-missing-tiles の入力待ちタイムアウト。ローカルの同検査55件は合格（コンソールエラー0）。この検査は一切変更せず、移しかえ修正後の先端で再実行して切り分ける。
- 390×844 初回 home は scrollHeight 1771px、main の可視操作14個（両パス）。390/820/1366の初回・再訪12件すべて合格。既存ホーム26件、ヒーロー16件、PWA52件、一般76件、PR-A55件はローカル合格。端末実機未確認。

### PR-B 再検査
- 修正後の検査対象 SHA: `41b162dd47ccd46270021713adcccca8e43c27a5`（直前との差分は recommendationRouteSuite の2行と本進捗記録のみ）。
- 着手前の基準 Actions: [単体 #411](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51495602470)、[ブラウザ #95](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51495602372)、[全教材 #38](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51495602503)。
- 再実行: [単体 #416 / 51772584352](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51772584352) 合格、[全教材 #41 / 51772584201](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51772584201) 合格。ブラウザ [#98 / 51772584284](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51772584284) で PWA、一般、ホーム、監査、補足 learner（daily-cards・learner-journey・PR-A55件）合格。前回のPR-A入力待ちタイムアウトは検査を変更せず解消。
- 390×844 / 820×1180 / 1366×768 の初回・再訪の写真と、一覧写真は CI browser evidence に保存。390の初回の高さ1771px・操作14個。320幅、文字拡大、キーボード、ルート/サブパス、2D/3D、オフラインの回帰も実施。実機・児童・学習効果は未確認。
- ローカルの全回帰：単体632件、ビルド、PWA52、一般76、ホーム38、テーマ397、ヒーロー16、PR-A55（ブラウザ合計634、基準622+12）、416課題・75動画を両パス、補足 daily-cards / learner-journey 合格。テーマは初回実行で移しかえ漏れまでの242件、移しかえ後の対象箇所から最後まで155件の分割検査で合計397件（両方のエラーログ0）。単一の全実行は CI #98 で検証。
- main は基点から差分なし（2026-12-25 JST 再確認）。
- CI #98 最終結果：全ジョブ成功。PWA52、一般76、ホーム38、テーマ397、ヒーロー16、PR-A55＝634件（基準622件）、補足2スクリプト合格。単体632、全教材416・75動画、監査も成功。既存件数を削らず、ホーム追加12件。確認した範囲で横はみ出し・コンソールエラー0。
- 画面写真と証拠：[ブラウザ成果物](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51772584284/artifacts/17844415146) の home/*-v069b-*.png（390/820/1366px、初回・再訪・一覧）、[補足成果物](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51772584284/artifacts/17842972722)。画面写真はリポジトリ外。
- 上記テスト済みコードからは、この進捗文書だけを追記して下書きPRを作成する。文書コミットのCIは別途再実行される。マージ・本番公開・PR-C着手は未承認のため行わない。

## PR-C「きょうの3こ」2026-12-27 JST

[下書き #24](https://github.com/Kou-no1/katachi-no-hoshi/pull/24) は main `73fc223e3a2427900bbb121bbe464f0d84819b90` 起点。初稿 `c9213cb` をレビュー後に修正。マージ・公開は未実施。

- 新規予定は基本、期限の来た復習（なければ確認）、確認の最大3件。学年・力・前提の重みを維持し、同じ課題を重ねない。自力正解は基本課題を優先するために使う。「まだの図」は現行版の履歴にない図。未解答・補助あり・誤答後も開いた図は既知とし、各枠の候補に未開封の図がない場合のみ再利用。復習は従来どおり期限順の先頭の図を使う。
- ホーム「ぜんぶの おだいを みる」から「きょうの おだい」へ。新しい予定の完了時に「ホームへ」「どうがを みる」「すきな おだいを えらぶ」を表示。動画は新規予定の外で選べる。
- 保存形式・キー、バックアップ、教材、採点、動画プレイヤーは変更なし。当日保存済みの5〜7件は途中で短縮せず、翌日から新規予定に切り替える。

### 検査対応表

|検査|変更理由と確認内容|
|---|---|
|src/daily/daily.test.ts|旧生成順の検査を新規3件と旧予定の読み込み・完了に分離。復習の図・順序、候補不足、重複、未解答の図を確認。16件から19件へ。|
|scripts/legacy-daily.mjs|新規予定に動画が含まれなくなったため、73fc223 が2026年12月4日（日本時間）に生成する5件を共通の保存済み予定として固定。図・順序・動画を維持する。|
|scripts/verify-answer-drafts.mjs|旧5件の動画を後回しにする経路を維持し、新規3件でも下書きの復元と手動採点を確認。ホームのリンク、日次見出し、終了3ボタンの文言と遷移先を検査。|
|scripts/verify-learner-journey.mjs|旧5件の再開・動画完走・後回しからの復帰を保存済み予定で検査。旧7件の最後を解いて完了し、翌日に別課題3件へ変わることも検査。|
|既存の全回帰|単体、PWA、一般、ホーム、テーマ、ヒーロー、PR-A、daily-cards、全416課題・75動画の両配信パスを維持。|
|画面確認|390×844、820×1180、1366×768 の毎日・終了画面で横はみ出し0px。日次領域のリンク・ボタンの短辺は最小51px。Tabで現在の課題、完了時は3ボタンに順に移動し、Enterで開始と各遷移先を確認。|

初稿のローカル検査で一度、savedMovieMission(false) の再開直後に .mission-link の取得が30秒でタイムアウトした。原因未確定。待ち時間や判定を緩めず、再実行と[初稿のCI](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/52089258041)で成功した。

レビュー再現検査は小1固定、2026年11月9日から60日間。補助あり正解・誤答後正解とも初稿では基本・確認の既出91回、課題22種類。修正後はどちらも既出0回、異なる121図と復習59回。課題数はそれぞれ77種類・80種類で、レビュー時の試作値92種類とは異なる。図の重複を直接検査する。実機・児童による確認は未実施。
