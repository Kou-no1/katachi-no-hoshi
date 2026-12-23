# R01 v0.68 きろくを つなぐ・つぎへ すすむ

2026-12-23　feature/r01-connect-v068、未公開。基点 14e42a9b6b0b64b689933bb51fece53267f77106。
PR #20 の公開は [51210874071](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51210874071)、本番再確認は [51211232369](https://github.com/Kou-no1/katachi-no-hoshi/actions/runs/51211232369)。

## 着手時

- 基礎だけの正解はポータルの集計対象外。記録は0こ、ホームは空の案内。後者の表示差はオーナー了承済み。0件では従来の案内を残す。
- 小学校は challengeNotice が常に seed+1 を選び、canonicalSeed は図数で剰余を取る。el-split-shape は4図の循環。集計は taskId ごと。自動進行は off 以外で有効だった。
- 以上はコードで照合。公開環境の記録を操作していない。

## 変更

- r01-topic-history、learner-growth、home、home-cards で現世代の15ステップを読み取り、子どもの達成数・スタンプ・続きに反映。保存先を統合せず、星・技能・復習予定には加算しない。main でリセット時に世代を更新。基礎コースから記録へ戻れる。2種類の書き出しに基礎が含まれないことを明記。
- next-step と next-challenge で未達成の図・次の課題を決定。小学校の文は指定19組。clear-notice で学びと進み具合を示し、明示的な on だけ自動で進む。daily は進み先を維持。
- 既存テストの削除・変更なし。learner-growth.test.ts が確認する旧表記を集計範囲の補足に使用。新しい単体検査は connect.test.ts、画面検査は verify-r01-start.mjs に追加。
- 19課題129図を基点の makeProblem で生成し、数値の別計算・選択肢と図の関係を照合。ふりがなは既存の算数読みで「辺」「角」「底面」「1だん」「対角線」を Chromium で目視。
- 初回の型検査で集計行の key が不足し修正。別タブ検査は同じ BrowserContext を共有するよう修正した。
- 単体625件（実行51222349911）。最新のSHA、件数と実行番号は下書きPR本文と [ブランチの実行履歴](https://github.com/Kou-no1/katachi-no-hoshi/actions?query=branch%3Afeature%2Fr01-connect-v068) を参照。画面写真はActionsの成果物 start/v068-*.png に保存。
- 実機・児童確認は未実施。学習効果は未評価。マージと公開は別途承認後。

### 保存できない場合の修正

実行51222349849で5幅と390pxのWebGL無効の6条件は合格。書き込み拒否時は自力2図の後に seed=2 に進んだ。src/progress/index.ts の read 内で、同じ記録の保存を再試行するときだけ active を維持する。復元・リセット処理とデータ形式はそのまま。書き込み失敗中と復帰時を単体テストにも追加。

実行51221689850の動画検査では、新しく表示された基礎の「前回のつづき」により高さ900pxでホーム動画の表示割合が15%未満になった。home-design.css で幅48rem以上の基礎の続きだけ見出しとリンクを横並びにした。ホーム順序・動画の再生条件・検査条件は変更なし。保存再試行の検査追加後は単体626件（51223005274）。
