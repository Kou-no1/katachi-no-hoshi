# カタチのほし v0.66.1 / v0.67　開発記録

## PR-A　2026-12-22 JST

- 本番 main は 559282a124c1d6a56c849c6da8731205235f7014。基点 feature/r01-reconstruction-v066 は 8a93b598600ff0ff285d694b2223a341f3854bb8。差分は前回の公開記録8行のみ。GitHubで両先端と差分を照合。
- 作業先 [fix/r01-camera-up-v0661](https://github.com/Kou-no1/katachi-no-hoshi/tree/fix/r01-camera-up-v0661)。[下書きPRと検査結果](https://github.com/Kou-no1/katachi-no-hoshi/pulls?q=is%3Apr+head%3Afix%2Fr01-camera-up-v0661) で最新SHA・PR番号を照合する。マージ・公開はオーナー承認待ち。
- src/shared/three-stage.ts で回転開始時に上方向だけをY軸へ戻す。タップ時のカメラ再計算はしない。描画終了時には解除済みのWebGLを再解放しない。積み木・切断・展開図はいずれも破棄前に消失時のリスナーを解除済み。
- src/section-lab/model.ts で「かど」を明記。src/labs/reconstruction.ts で別解の案内を square だけに限定。
- .github/workflows/r01-release-browser.yml と .github/workflows/r01-full-catalog.yml の対象を feature/r01-* と fix/r01-* に拡大。deploy.yml は変更しない。承認後に別PRで公開条件を追加する。
- scripts/verify-r01-start.mjs から scripts/verify-r01-camera.mjs を実行。実際のThree.jsのカメラとWebGLコンテキストをテスト用ブラウザ内で観測。既存検査を維持。
- ローカルの3教材を Chromium + SwiftShader、768×1024で検証。修正前は3教材とも上方向が負のZ軸のままで、2D往復20回後に16個の描画領域が残った。修正後は真上タップで位置・向き不変、縦横の回転でY軸が上、描画領域は21個中1個だけ有効。実機・児童試用は未実施。

## 次の作業

PR-Aの下書き作成で停止。公開確認までPR-Bの実装・24問の検算は行わない。公開後のmainから feature/r01-predict-build-v067 を作成し、まず指示書B-3の24問を再計算する。不一致があれば報告して停止する。公開後は本書に日時・SHA・戻し方を追記する。

## PR-A 実装先端と検査記録

実装先端は `b1ffd58df7d60d11a899a0d54a2b5ab24b4b5695`。この検査記録だけを次のコミットで追記する。今回の更新対象は本書と上記の7ファイル。mainとの差分には基点に含まれる docs/R01-V066-PROGRESS.md の8行も含む。

| 検査 | 実行 | 結果 |
| --- | --- | --- |
| 単体・ビルド | [50932711423](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/50932711423) | 74ファイル549件合格 |
| ブラウザ | [50932711292](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/50932711292) | PWA50、一般76、ホーム26、テーマ290、入口16の計458件合格。既存452件に3教材×2配信パスを追加 |
| 全教材 | [50932711362](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/50932711362) | ルート・サブパスとも416課題、75動画、MP4関連18セットの読み込み合格。依存監査合格 |

ローカルの幅390・820・1366pxで、ヒントと三面図の既存3問の正解文を確認した。回帰検査では2D代替・WebGL消失時の切替も確認。動画の全編視聴、実機試用、児童による学習効果の確認はしていない。公開環境は未変更。

下書き作成時に停止するため、GitHubで作成時に決まる番号と記録コミットのSHAは、上記のPRリンクで参照し、再開時に本書へ転記する。

## PR-A 公開済み　2026-12-22 10時23分 JST

[PR #19](https://github.com/Kou-no1/katachi-no-hoshi/pull/19) の承認先端 67000cad80a153a924d6d911f4b569b24e9251b8 をマージ。公開SHA c41093061f7a0bd788a1d128172c6b63f4c52c6b。先端検査 50934414250 / 50934414213 / 50934414261、main再検査50943991725と[配信50943991890](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/50943991890)が成功。新規ブラウザでの[公開URL検査50944205435](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/50944205435)も成功。3教材のカメラと20往復後のコンテキスト数を確認。実機・児童試用は未実施。戻す場合は公開コミットを親1基準でrevertする別PRを作り、旧版の横倒しの再発に注意して検査・承認後に配信する。

## PR-B　v0.67 よそうして つくる

基点は公開済みの c41093061f7a0bd788a1d128172c6b63f4c52c6b。開発ブランチ [feature/r01-predict-build-v067](https://github.com/Kou-no1/katachi-no-hoshi/tree/feature/r01-predict-build-v067)。[PR番号と先端](https://github.com/Kou-no1/katachi-no-hoshi/pulls?q=is%3Apr+head%3Afeature%2Fr01-predict-build-v067) は下書き作成直後に停止するためGitHubのPR画面を参照。

- src/reconstruction-practice/ の problems.ts、solver.ts、session.ts、index.ts、style.css、solver.test.ts、session.test.ts を追加。正本の高さから見本を投影し、列挙を出題時に実行。採点は既存の三方向照合を使う。先に予想し、作った形を確かめ、上限を考え、別の図を模型なしで解く。
- src/labs/reconstruction.ts、src/main.ts、src/types.ts、src/daily/planner.ts で画面と記録・住所を接続。既存画面で正解した後だけ入口を表示。紙の問題を開いた後は同じIDの記録が紙に切り替わるため、戻ったときの作品は閲覧用。紙だけの直リンクでは理由とその正否はnull。途中保存キーや新規の星は作らない。
- src/labs/net-atlas.ts は予想中だけ折り操作をロック。src/labs/solids.ts の題・ヒントと src/portal/catalog.ts の題は「かどの 近く」に修正。派生問題のヒントは元の問題固有の高さを教えない。理由の場所は真上の模型の枠と、回答後の前・右よこの枠で対応づける。
- scripts/verify-r01-start.mjs と scripts/verify-r01-pwa.mjs は検査追加のみ。画像はActionsの証跡に保存し、リポジトリには含めない。変更記録は本書。deploy.yml、保存処理、幾何計算、登録課題数は変更しない。
- 最初の実装 dbf5d74 で単体 [50945686175](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/50945686175) が583件合格。全教材 [50945686177](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/50945686177) が両パス416課題・75動画・MP4関連18セット合格。WebGLを使えない場合の初期化エラーを検出したので事前判定を追加し、検査用の描画領域は直後に解放する。
- 検算は24組すべて別の投影で、理由12問も一致。列は順に解の数・最少・最大・理由の座標 (x,z) と上限。解の数が複数のとき、作る問題は最少、紙の形は偶数が最少、奇数が最大。

| 形式 | 問題 | 解 | 最少 | 最大 | 理由 | 照合 |
|---|---|---:|---:|---:|---:|---|
| build | corner 0 | 1 | 4 | 4 | (0,0) → 2 | 一致  |
| build | corner 1 | 1 | 4 | 4 | (0,0) → 1 | 一致  |
| build | corner 2 | 1 | 4 | 4 | (1,1) → 1 | 一致  |
| build | corner 3 | 1 | 5 | 5 | (1,0) → 2 | 一致  |
| build | square 0 | 7 | 6 | 8 | (0,0) → 2 | 一致  |
| build | square 1 | 7 | 8 | 10 | (2,0) → 1 | 一致  |
| build | square 2 | 7 | 7 | 9 | (0,0) → 2 | 一致  |
| build | square 3 | 265 | 12 | 18 | (0,0) → 2 | 一致  |
| build | stairs 0 | 1 | 7 | 7 | (2,0) → 3 | 一致  |
| build | stairs 1 | 2 | 7 | 8 | (0,0) → 1 | 一致  |
| build | stairs 2 | 5 | 9 | 11 | (1,0) → 2 | 一致  |
| build | stairs 3 | 5 | 10 | 12 | (0,0) → 1 | 一致  |
| paper | corner 0 | 1 | 4 | 4 | — | 一致  |
| paper | corner 1 | 1 | 4 | 4 | — | 一致  |
| paper | corner 2 | 1 | 5 | 5 | — | 一致  |
| paper | corner 3 | 1 | 5 | 5 | — | 一致  |
| paper | square 0 | 7 | 6 | 8 | — | 一致  |
| paper | square 1 | 7 | 8 | 10 | — | 一致  |
| paper | square 2 | 2 | 6 | 7 | — | 一致  |
| paper | square 3 | 2 | 8 | 9 | — | 一致  |
| paper | stairs 0 | 1 | 7 | 7 | — | 一致  |
| paper | stairs 1 | 2 | 8 | 9 | — | 一致  |
| paper | stairs 2 | 5 | 9 | 11 | — | 一致  |
| paper | stairs 3 | 17 | 12 | 15 | — | 一致  |

ローカルではChromiumの320・390・768・1366px×WebGLと強制2Dで各12問、820pxのWebGLで代表1問、計97経路を完走。390pxで必要な操作が同一画面に入ること、読みが「うえ」「みぎよこ」「なんだん」となることを確認。統合検査・スクリーンショットへのリンクは下書きPRに記載する。実機と児童の確認は未実施。PR-Bは承認までマージ・公開しない。

### PR #20 再レビュー対応（2026-12-22）

- 起点 9f99c78bca9b524c9ddd7da5ba7f7696acdd63b9。src/portal/home-cards.ts の復習欄だけで三面図の seed を保持。「前回のつづき」は従来通り。
- src/portal/home-cards.test.ts で8種類の seed を確認。ブラウザでは紙の形の誤答から翌日の復習リンクを開き、自力正解後の一覧を確認する。
- 理由12問の指定を上表に反映。上限の検算を維持し、単体・ブラウザの期待値も更新。新しい先端と検査結果は [PR #20 の検査履歴](https://github.com/Kou-no1/katachi-no-hoshi/pull/20/checks) を参照。未公開。
