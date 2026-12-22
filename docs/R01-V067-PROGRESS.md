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
