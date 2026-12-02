/** Readings for the authored interface. Keep readings local and reviewable. */
const READINGS: Record<string, string> = {
  "人": "ひと",
  "結": "むす",
  "沿": "そ",
  "間": "あいだ",
  "全体": "ぜんたい",
  "和": "わ",
  "中に": "なかに",
  "空にする": "からにする",
  "上から": "うえから",
  "下から": "したから",
  "教材の数": "きょうざいのかず",
  "鏡映": "きょうえい",
  "基線": "きせん",
  "分類": "ぶんるい",
  "周長": "しゅうちょう",
  "等積変形": "とうせきへんけい",
  "拡大率": "かくだいりつ",
  "面積比": "めんせきひ",
  "引": "ひ",
  "底辺": "ていへん",
  "反対": "はんたい",
  "台形": "だいけい",
  "半回転": "はんかいてん",
  "足": "た",
  "内": "うち",
  "底面積": "ていめんせき",
  "底面": "ていめん",
  "時計": "とけい",
  "拡大": "かくだい",
  "円周率": "えんしゅうりつ",
  "三角柱": "さんかくちゅう",
  "正三角形": "せいさんかくけい",
  "平行四辺形": "へいこうしへんけい",
  "動画": "どうが",
  "類題": "るいだい",
  "週": "しゅう",
  "日数": "にっすう",
  "印刷": "いんさつ",
  "四": "よん",
  "秒": "びょう",
  "列": "れつ",
  "実線": "じっせん",
  "方眼": "ほうがん",
  "字幕": "じまく",
  "再生": "さいせい",
  "音声": "おんせい",
  "全画面": "ぜんがめん",
  "速さ": "はやさ",
  "停止": "ていし",
  "完了": "かんりょう",
  "選択": "せんたく",
  "開始": "かいし",
  "秒数": "びょうすう",
  "関連": "かんれん",
  "隣": "とな",
  "分割": "ぶんかつ",
  "算数": "さんすう",
  "時計回り": "とけいまわり",
  "別の日": "べつのひ",
  "周の長さ": "しゅうのながさ",
  "境界": "きょうかい",
  "投影": "とうえい",
  "正投影": "せいとうえい",
  "表面": "ひょうめん",
  "底角": "ていかく",
  "対辺": "たいへん",
  "上底": "じょうてい",
  "下底": "かてい",
  "角柱": "かくちゅう",
  "円周": "えんしゅう",
  "単位面積": "たんいめんせき",
  "線分": "せんぶん",
  "二等分": "にとうぶん",
  "対称の軸": "たいしょうのじく",
  "２乗": "にじょう",
  "合計": "ごうけい",
  "基準": "きじゅん",
  "庫": "こ",
  "倉庫": "そうこ",
  "縮図": "しゅくず",
  "庭": "にわ",
  "隊": "たい",
  "道具": "どうぐ",
  "設計図": "せっけいず",
  "日間": "にちかん",
  "最近": "さいきん",
  "扇形": "おうぎがた",
  "個数": "こすう",
  "一方": "いっぽう",
  "他方": "たほう",
  "囲": "かこ",
  "等": "ひと",
  "問目": "もんめ",
  "用紙": "ようし",
  "保護者": "ほごしゃ",
  "週別": "しゅうべつ",
  "状態": "じょうたい",
  "動画一覧": "どうがいちらん",
  "案内": "あんない",
  "積の": "せきの",
  "積です": "せきです",
  "視聴": "しちょう",
  "面数": "めんすう",
  "分間": "ふんかん",
  "順番": "じゅんばん",
  "日時": "にちじ",
  "日付": "ひづけ",
  "未確認": "みかくにん",
  "回数": "かいすう",
  "小学": "しょうがく",
  "対象": "たいしょう",
  "学校": "がっこう",
  "活動": "かつどう",
  "現在": "げんざい",
  "教科書": "きょうかしょ",
  "乗": "じょう",
  "外側": "そとがわ",
  "面上": "めんじょう",
  対応:'たいおう', 聞:'き', 紙:'かみ', 集:'あつ', 元:'もと',
  今日:'きょう', 科目:'かもく', 数学:'すうがく', 小学校:'しょうがっこう', 中学校:'ちゅうがっこう', 高校:'こうこう',
  小1:'しょういち',小2:'しょうに',小3:'しょうさん',小4:'しょうよん',小5:'しょうご',小6:'しょうろく',中1:'ちゅういち',中2:'ちゅうに',中3:'ちゅうさん',
  単元:'たんげん', 特徴:'とくちょう', 根拠:'こんきょ', 説明:'せつめい', 実験室:'じっけんしつ', 図鑑:'ずかん', 問題集:'もんだいしゅう', 問題:'もんだい',
  分解:'ぶんかい', 合成:'ごうせい', 方向:'ほうこう', 視点:'してん', 角の:'かくの', 面積感覚:'めんせきかんかく', 技能:'ぎのう', 基礎:'きそ',
  復習:'ふくしゅう', 独力:'どくりょく', 発展:'はってん', 計量:'けいりょう', 分度器:'ぶんどき', 平行線:'へいこうせん', 平行:'へいこう', 垂直:'すいちょく',
  四角形:'しかくけい', 合同:'ごうどう', 証明:'しょうめい', 相似:'そうじ', 三平方:'さんへいほう', 定理:'ていり', 円周角:'えんしゅうかく', 性質:'せいしつ', 作図:'さくず',
  二等辺三角形:'にとうへんさんかくけい', 多角形:'たかくけい', 多面体:'ためんたい', 方程式:'ほうていしき', 三角比:'さんかくひ', 軌跡:'きせき',
  直線:'ちょくせん', 積分:'せきぶん', 曲線:'きょくせん', 二次曲線:'にじきょくせん', 複素数平面:'ふくそすうへいめん', 補助線:'ほじょせん', 複数:'ふくすう', 解法:'かいほう',
  求:'もと', 資料:'しりょう', 教材:'きょうざい', 準備中:'じゅんびちゅう', 解説:'かいせつ', 調:'しら', 気:'き', 残:'のこ', 持:'も', 接:'せっ', 力:'ちから',
  付き:'つき', 考え方:'かんがえかた', 遊び方:'あそびかた', 問:'もん', 例:'れい', 回目:'かいめ', 思い出:'おもいだ', 見つ:'みつ',
  入口: 'いりぐち', 系統: 'けいとう', 比較: 'ひかく', 実物: 'じつぶつ', 理解: 'りかい', 支援: 'しえん',
  初見: 'しょけん', 最初: 'さいしょ', 手伝: 'てつだ',
  位置: 'いち', 場合: 'ばあい', 数回: 'すうかい', 決: 'き',
  初回: 'しょかい', 用: 'よう', 開: 'ひら',
  設計室: 'せっけいしつ', 対称: 'たいしょう', 拡大縮小: 'かくだいしゅくしょう', 面積: 'めんせき',
  表面積: 'ひょうめんせき', 体積: 'たいせき', 直方体: 'ちょくほうたい', 投影図: 'とうえいず', 復元: 'ふくげん',
  空間: 'くうかん', 中学: 'ちゅうがく', 変身: 'へんしん', 何倍: 'なんばい', 何行: 'なんぎょう', 倍率: 'ばいりつ',
  階段: 'かいだん', 距離: 'きょり', 完成: 'かんせい', 正方形: 'せいほうけい', 三角形: 'さんかくけい', 長方形: 'ちょうほうけい',
  左右: 'さゆう', 今度: 'こんど', 両方: 'りょうほう', 半分: 'はんぶん', 以上: 'いじょう', 整数: 'せいすう', 単位: 'たんい',
  確認: 'かくにん', 回転体: 'かいてんたい', 切断: 'せつだん', 断面: 'だんめん', 円柱: 'えんちゅう', 円錐: 'えんすい', 球: 'きゅう',
  直角三角形: 'ちょっかくさんかくけい', 直角: 'ちょっかく', 半円: 'はんえん', 直径: 'ちょっけい', 頂点: 'ちょうてん',
  六角形: 'ろっかくけい', 正六角形: 'せいろっかくけい', 平面: 'へいめん', 輪郭: 'りんかく', 角度: 'かくど',
  対角線: 'たいかくせん', 斜め: 'ななめ', 交点: 'こうてん', 正面: 'しょうめん', 高さ: 'たかさ', 長さ: 'ながさ', 半径: 'はんけい',
  立体: 'りったい', 研究: 'けんきゅう', 課題: 'かだい', 透明: 'とうめい', 表示中: 'ひょうじちゅう',
  読: 'よ', 鏡: 'かがみ', 倍: 'ばい', 横: 'よこ', 縦: 'たて', 行: 'ぎょう', 色: 'いろ', 順: 'じゅん',
  大人: 'おとな', 一緒: 'いっしょ', 組: 'く', 慣: 'な', 進: 'すす',
  注目: 'ちゅうもく', 切り口: 'きりくち', 緑: 'みどり', 点: 'てん', 円: 'えん', 本: 'ほん', 通: 'とお', 交: 'まじ',
  近: 'ちか', 遠: 'とお', 離: 'はな', 空: 'あ', 大: 'おお', 比: 'くら', 表: 'あらわ', 消: 'け', 探: 'さが', 入: 'い',
  草: 'くさ', 青: 'あお', 夕焼: 'ゆうや', 赤: 'あか', 軸: 'じく', 角: 'かど', 細: 'ほそ', 弧: 'こ', 端: 'はし',
  図: 'ず', 覚: 'おぼ', 外: 'そと', 広: 'ひろ', 量: 'りょう', 答: 'こた', 切: 'き',
  見本: 'みほん', 基地: 'きち', 作品: 'さくひん', 制作: 'せいさく', 途中: 'とちゅう', 手前: 'てまえ', 黄色: 'きいろ', 丸: 'まる',
  作: 'つく', 飾: 'かざ', 戻: 'もど', 高: 'たか', 奥: 'おく', 取: 'と', 遊: 'あそ', 線: 'せん',
  学習記録: 'がくしゅうきろく', 研究所: 'けんきゅうじょ', 展開図: 'てんかいず',
  立方体: 'りっぽうたい', 図形: 'ずけい', 地図: 'ちず', 工房: 'こうぼう',
  建築: 'けんちく', 建物: 'たてもの', 三角: 'さんかく', 四角: 'しかく',
  何個: 'なんこ', 何度: 'なんど', 一度: 'いちど', 予想: 'よそう',
  回転: 'かいてん', 移動: 'いどう', 操作: 'そうさ', 矢印: 'やじるし',
  数字: 'すうじ', 点線: 'てんせん', 場所: 'ばしょ', 片方: 'かたほう',
  自由: 'じゆう', 自分: 'じぶん', 発見: 'はっけん', 正解: 'せいかい',
  成功: 'せいこう', 挑戦: 'ちょうせん', 十字: 'じゅうじ', 中心: 'ちゅうしん',
  右側: 'みぎがわ', 番号: 'ばんごう', 画面: 'がめん', 表示: 'ひょうじ',
  記録: 'きろく', 保存: 'ほぞん', 入力: 'にゅうりょく', 名前: 'なまえ',
  不要: 'ふよう', 先生: 'せんせい', 学年: 'がくねん', 学習: 'がくしゅう',
  試作: 'しさく', 外部: 'がいぶ', 送信: 'そうしん', 機能: 'きのう',
  端末: 'たんまつ', 設定: 'せってい', 未対応: 'みたいおう', 宇宙: 'うちゅう',
  冒険: 'ぼうけん', 部分: 'ぶぶん', 向: 'む', 面: 'めん', 辺: 'へん',
  形: 'かたち', 見: 'み', 動: 'うご', 選: 'えら', 置: 'お', 運: 'はこ',
  回: 'まわ', 度: 'ど', 合: 'あ', 長: 'なが', 上: 'うえ', 下: 'した',
  左: 'ひだり', 右: 'みぎ', 前: 'まえ', 後: 'あと', 数: 'かず',
  積: 'つ', 木: 'き', 何: 'なん', 先: 'さき', 考: 'かんが', 折: 'お',
  箱: 'はこ', 同: 'おな', 使: 'つか', 少: 'すこ', 別: 'べつ', 新: 'あたら',
  一: 'ひと', 星: 'ほし', 違: 'ちが', 方: 'かた', 小: 'ちい', 目: 'め',
  好: 'す', 学: 'まな', 競: 'きそ', 速: 'はや', 声: 'こえ', 異: 'こと',
  初: 'はじ', 子: 'こ', 確: 'たし', 分: 'わ', 手: 'て', 増: 'ふ',
  思: 'おも', 押: 'お', 変: 'か', 閉: 'と', 重: 'かさ', 直: 'なお',
  試: 'ため', 次: 'つぎ', 出: 'で', 指: 'ゆび',
};
const keys = Object.keys(READINGS).sort((a,b) => b.length-a.length);
const hasKanji = (value: string) => /[\p{Script=Han}々]/u.test(value);

export function readingSegments(text: string): { text: string; reading?: string }[] {
  const segments: { text: string; reading?: string }[] = [];
  let index = 0;
  while (index < text.length) {
    const word = keys.find(key => text.startsWith(key,index));
    if (!word) {
      const last = segments.at(-1);
      if (last && !last.reading) last.text += text[index];
      else segments.push({text:text[index]});
      index++;
      continue;
    }
    let reading = READINGS[word];
    if (word === '分' && /[0-9０-９]\s*$/.test(text.slice(0,index))) {
      reading = /[013468０１３４６８]\s*$/.test(text.slice(0,index)) ? 'ぷん' : 'ふん';
    }
    if (word === '回' && /[0-9０-９一二三四五六七八九十]\s*$/u.test(text.slice(0,index))) reading = 'かい';
    if (word === '数' && text[index+1] === 'え') reading = 'かぞ';
    if (word === '何' && text[index+1] === 'を') reading = 'なに';
    if (word === '出' && text[index+1] === 'さ') reading = 'だ';
    if (word === '分' && /マス\s*$/u.test(text.slice(0,index))) reading = 'ぶん';
    if (word === '入' && text[index+1] === 'っ') reading = 'はい';
    if (word === '入' && text[index+1] === 'る') reading = 'はい';
    if (word === '行' && /^[くけ]/u.test(text.slice(index+1))) reading = 'い';
    if (word === '本' && /[3３]\s*$/u.test(text.slice(0,index))) reading = 'ぼん';
    if (word === '本' && /[168１６８]\s*$/u.test(text.slice(0,index))) reading = 'ぽん';
    segments.push({text:word,reading});
    index += word.length;
  }
  return segments;
}

/** Remove only pronunciation annotations, keeping the original Japanese wording. */
export function baseText(element: Element | null): string {
  if (!element) return '';
  const clone = element.cloneNode(true) as Element;
  clone.querySelectorAll('rt,rp').forEach(node => node.remove());
  return clone.textContent ?? '';
}

function annotate(root: Node) {
  const document = root.ownerDocument!;
  const nodes: Text[] = [];
  const add = (node: Node) => {
    if (node.nodeType !== Node.TEXT_NODE || !hasKanji(node.textContent ?? '')) return;
    const parent = node.parentElement;
    if (!parent || parent.closest('ruby,script,style,textarea,option,svg,[data-no-ruby]')) return;
    nodes.push(node as Text);
  };
  if (root.nodeType === Node.TEXT_NODE) add(root);
  else {
    const walker = document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    let node: Node | null;
    while ((node=walker.nextNode())) add(node);
  }
  for (const node of nodes) {
    const segments = readingSegments(node.data);
    if (!segments.some(segment=>segment.reading)) continue;
    const fragment = document.createDocumentFragment();
    for (const segment of segments) {
      if (!segment.reading) { fragment.append(segment.text); continue; }
      const ruby = document.createElement('ruby');
      ruby.append(segment.text);
      const rt = document.createElement('rt');
      rt.textContent = segment.reading;
      rt.setAttribute('aria-hidden','true');
      ruby.append(rt);
      fragment.append(ruby);
    }
    node.replaceWith(fragment);
  }
}

/** Covers both initial markup and text inserted by missions, hints and feedback. */
export function observeFurigana(root: HTMLElement): () => void {
  annotate(root);
  const observer = new MutationObserver(records => {
    const targets = new Set<Node>();
    for (const record of records) {
      if (record.type === 'characterData') targets.add(record.target);
      else record.addedNodes.forEach(node=>targets.add(node));
    }
    targets.forEach(node=>{ if (root.contains(node)) annotate(node); });
  });
  observer.observe(root,{childList:true,characterData:true,subtree:true});
  return ()=>observer.disconnect();
}
