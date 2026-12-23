import type { GameContext } from '../types';
import { projectBlocks, type Block, type BlockView, type ProjectedCell } from '../geometry/blocks';
import { columnHeight, editColumn, type ColumnAction } from '../geometry/construction';
import { RECONSTRUCTION_TASKS, RECONSTRUCTION_VIEWS, validateReconstruction } from '../geometry/reconstruction';
import { createBlockScene, type ConstructionView } from '../shared/block-scene';
import {compareReconstructionCells,comparisonCounts,CELL_SYMBOLS,CELL_LABELS} from '../geometry/reconstruction-compare';
import './reconstruction.css';
import {mountPractice} from '../reconstruction-practice';

const VIEW_NAMES: Record<ConstructionView, string> = { diagonal: 'ななめ', front: '前', side: '右よこ', top: '上' };
const drafts = new Map<string, Block[]>();
const clone = (blocks: readonly Block[]): Block[] => blocks.map((block) => ({ ...block }));

/** Static 3 × 3 frame. Keep the origin instead of centering each silhouette. */
function projectionSvg(cells: readonly ProjectedCell[], view: BlockView, compact?: 'goal'|'live'): string {
  const keys = new Set(cells.map(({ u, v }) => `${u},${v}`));
  const minU = view === 'side' ? -2 : 0;
  const maxV = view === 'top' ? 0 : 2;
  const squares = Array.from({ length: 9 }, (_, index) => {
    const col = index % 3, row = Math.floor(index / 3);
    const selected = keys.has(`${minU + col},${maxV - row}`);
    const color = compact === 'live' ? '#65c8b4' : '#8cb8d4';
    return `<rect data-filled="${selected}" x="${18 + col * 26}" y="${12 + row * 26}" width="26" height="26" fill="${selected ? color : '#fffdf8'}" stroke="${selected ? '#20314e' : '#c4c9cd'}" stroke-width="${selected ? 1.4 : .9}"/>`;
  }).join('');
  const captions = view === 'top' ? '↓ テマエ' : view === 'side' ? '← テマエ' : 'マエ';
  const marker = view === 'top' ? '<text x="24" y="25" fill="#74571f" font-size="11">★</text>' : '';
  if (compact) return `<svg viewBox="14 8 86 86" aria-hidden="true">${squares}${marker}</svg>`;
  const numbers = [0, 1, 2].map((col) => `<text x="${31 + col * 26}" y="${view === 'top' ? 105 : 106}" text-anchor="middle" fill="#4e6076" font-size="10">${view === 'side' ? 2 - col : col}</text>`).join('');
  return `<svg viewBox="0 0 114 127" aria-hidden="true">${squares}${marker}${numbers}<text x="57" y="122" text-anchor="middle" fill="#4e6076" font-size="9">${captions}</text></svg>`;
}

function describeProjection(cells: readonly ProjectedCell[], view: BlockView): string {
  if(!cells.length)return `${VIEW_NAMES[view]}から見た図。ぬられたマスはありません。`;
  return `${VIEW_NAMES[view]}から見た図。ぬられたマスは、${cells.map(({ u, v }) => view === 'top'
    ? `左から${u + 1}ばんめ、奥から${1 - v}ばんめ`
    : `左から${view === 'side' ? u + 3 : u + 1}ばんめ、下から${v + 1}だんめ`).join('。')}。`;
}

export function mountReconstruction(container: HTMLElement, context: GameContext): () => void {
  if (context.startAtCheck && context.practice)
    return mountPractice(container,context,context.practice,{projectionSvg,describeProjection});
  let taskIndex = 0;
  let blocks: Block[] = [];
  let history: Block[][] = [];
  let action: ColumnAction = 'add';
  let view: ConstructionView = 'diagonal';
  let hintOpen = false;
  let comparisonOpen=false,comparisonView:BlockView='front',comparisonCell:number|null=null;
  let rendererMode:'2d'|'3d'='2d';
  const awarded = new Set<string>();
  const abort = new AbortController();
  const current = () => RECONSTRUCTION_TASKS[taskIndex];

  container.innerHTML = `<div class="reconstruction-missions" aria-label="図の問題をえらぶ"></div>
    <section class="lab-stage reconstruction-stage">
      <div class="stage-workspace reconstruction-workspace">
        <div class="reconstruction-world">
          <div class="reconstruction-title"><h2 class="task-title"></h2><span id="reconstruction-count"></span></div>
          <div class="reconstruction-plans">
            <div class="reconstruction-keys"><span></span><span>見本</span><span>いま</span></div>
            <div class="reconstruction-projections"></div>
          </div>
          <div class="reconstruction-tools" role="group" aria-label="つみきの操作">
            <button type="button" class="button button-soft" data-reconstruction-action="add" aria-pressed="true">＋ つむ</button><button type="button" class="button button-soft" data-reconstruction-action="remove" aria-pressed="false">− とる</button><button type="button" class="button button-soft" id="reconstruction-undo">もどす</button>
          </div>
          <p data-reconstruction-instruction></p>
          <div class="canvas-host reconstruction-scene" id="reconstruction-mine" role="img" aria-label="あなたが作っている建物"></div>
          <div class="reconstruction-result">
            <p class="feedback" id="reconstruction-feedback" role="status" aria-live="polite" aria-atomic="true"></p>
            <button type="button" class="button button-primary" id="reconstruction-check">図とくらべる</button>
            <button type="button" class="button button-soft" id="reconstruction-next" hidden>つぎの図へ</button>
          </div>
          <a class="button button-primary" data-practice-entry hidden>よそうして つくる →</a>
          <div class="reconstruction-views">${(Object.keys(VIEW_NAMES) as ConstructionView[]).map((name) => `<button type="button" class="button button-soft" data-reconstruction-view="${name}" aria-pressed="${name === view}">${VIEW_NAMES[name]}</button>`).join('')}</div>
          <p data-reconstruction-render-mode data-mode="2d" role="status"></p>
          <div class="reconstruction-compare-buttons"><button type="button" data-reconstruction-3d aria-pressed="false">3Dで みる</button><button type="button" data-reconstruction-2d aria-pressed="true">2Dで みる</button><button type="button" data-reconstruction-zoom="in">大きく</button><button type="button" data-reconstruction-zoom="out">小さく</button><button type="button" data-reconstruction-reset-view>はじめの むき</button></div>
        </div>
        <aside class="stage-controller reconstruction-controller" aria-label="図から建物を作る操作">
          <h3>マスでも つくれるよ</h3>
          <p class="small-text">数字は つみきの 高さだよ。</p>
          <div class="reconstruction-grid" aria-label="上から見た９つの場所"></div><p class="small-text reconstruction-grid-front">↓ 手前</p><button type="button" class="button button-soft" data-reconstruction-compare-return hidden>図の くらべ方へ もどる</button>
          <button type="button" class="button button-soft" id="reconstruction-clear">やりなおす</button>
          <button type="button" class="button button-soft" data-reconstruction-compare aria-expanded="false">図の ちがいを みる（ヒント）</button>
          <button type="button" class="button button-soft" id="reconstruction-hint" aria-expanded="false">ヒント</button><p class="small-text reconstruction-hint" id="reconstruction-hint-copy" hidden></p>
          <details><summary>あそびかた</summary>
            <p class="task-description"></p>
            <p>図の ★と ゆかの 黄色い丸が 左おく。オレンジの 線が 手前だよ。右よこの 図は 左が 手前だよ。</p>
            <p>＋は いちばん上に つむよ。−は いちばん上を とるよ。見えない マスは「上」で 見てみよう。</p>
            <p>同じ３つの図になる建物が、いくつもあることがあるよ。</p>
            <p>作りかけは、このタブの中で覚えているよ。再読み込みすると消えるよ。</p>
          </details>
        </aside>
      </div>
      <section class="reconstruction-comparison" data-reconstruction-comparison hidden><h3>同じ むきの 図を くらべよう</h3><p>見本の図と、いま作っている建物の図を くらべる ヒントだよ。マスを えらぶと、どの ばしょを しらべるか わかるよ。</p><div class="reconstruction-compare-buttons" role="group" aria-label="比較する方向">${RECONSTRUCTION_VIEWS.map(v=>`<button type="button" data-reconstruction-compare-view="${v}" aria-pressed="${v==='front'}">${VIEW_NAMES[v]}</button>`).join('')}</div><div class="reconstruction-compare-pair"><div><h4>見本</h4><div data-reconstruction-compare-target role="img"></div></div><div><h4>いまの 図</h4><div data-reconstruction-compare-actual role="img"></div></div></div><p data-reconstruction-compare-count role="status" aria-live="polite"></p><p>✓ おなじ　＋ たりない　× はみだし　・ どちらも なし</p><div class="reconstruction-compare-grid" role="group" aria-label="図のちがいを選ぶ">${Array.from({length:9},(_,i)=>`<button type="button" data-reconstruction-compare-cell="${i}" aria-pressed="false"><span aria-hidden="true">・</span></button>`).join('')}</div><p data-reconstruction-ray-note>しらべたい マスを えらぼう。</p><div class="reconstruction-compare-buttons"><button type="button" data-reconstruction-align>模型も 同じ むきで みる</button><button type="button" data-reconstruction-ray-go disabled>しるしの ばしょへ</button><button type="button" data-reconstruction-ray-clear>マスの しるしを 消す</button><a href="#projection-lab">つみきの かさなりラボへ</a></div><p>しるしの ある 床の ばしょを 見よう。いくつかの 場所が 同じ マスに かさなるよ。しるしは 正解の置き場所を 決めるものでは ないよ。</p><button type="button" data-reconstruction-compare-close>ヒントを とじる</button></section>
    </section>`;

  const get = <T extends HTMLElement = HTMLElement>(selector: string) => container.querySelector<T>(selector)!;
  function showMode(mode:'2d'|'3d'){
    rendererMode=mode;
    const status=get('[data-reconstruction-render-mode]');status.dataset.mode=mode;
    status.textContent=mode==='3d'?'3D ・ ドラッグで まわせるよ。':'2D ・ ボタンで むきを かえよう。';
    get('[data-reconstruction-3d]').setAttribute('aria-pressed',String(mode==='3d'));
    get('[data-reconstruction-2d]').setAttribute('aria-pressed',String(mode==='2d'));
  }
  const makeScene=(force2d:boolean)=>createBlockScene(get('#reconstruction-mine'),{force2d,interactive:true,maxDpr:1.5,antialias:false,onMode:showMode,onColumn:index=>edit(index)});
  let scene=makeScene(false);
  function switchScene(next:'2d'|'3d'){
    scene.dispose();scene=makeScene(next==='2d');scene.setBlocks(blocks);scene.setView(view);
  }
  function focus(selector:string){const target=get(selector);target.focus({preventScroll:true});target.scrollIntoView({block:'nearest',behavior:'instant'});}
  function renderComparison(){
    get('[data-reconstruction-comparison]').hidden=!comparisonOpen;
    get('[data-reconstruction-compare-return]').hidden=!comparisonOpen;
    get('[data-reconstruction-compare]').setAttribute('aria-expanded',String(comparisonOpen));
    const cards=compareReconstructionCells(blocks,current(),comparisonView);
    const selected=comparisonOpen&&comparisonCell!==null?cards[comparisonCell]:null;
    for(const button of container.querySelectorAll<HTMLButtonElement>('[data-reconstruction-column]')){
      const related=selected?.columns.includes(Number(button.dataset.reconstructionColumn))??false;
      button.dataset.reconstructionRay=String(related);
      const label=button.getAttribute('aria-label')!.replace(/、しらべている マスの 方向$/,'');
      button.setAttribute('aria-label',label+(related?'、しらべている マスの 方向':''));
    }
    if(!comparisonOpen)return;
    get<HTMLButtonElement>('[data-reconstruction-ray-go]').disabled=!selected;
    const actual=cards.filter(c=>c.actual);
    const target=current().projections[comparisonView];
    const a=get('[data-reconstruction-compare-actual]'),t=get('[data-reconstruction-compare-target]');
    a.innerHTML=projectionSvg(actual,comparisonView);a.setAttribute('aria-label','いまの 図。'+describeProjection(actual,comparisonView));
    t.innerHTML=projectionSvg(target,comparisonView);t.setAttribute('aria-label','見本。'+describeProjection(target,comparisonView));
    const counts=comparisonCounts(cards),count=get('[data-reconstruction-compare-count]');
    count.dataset.missing=String(counts.missing);count.dataset.extra=String(counts.extra);count.dataset.matching=String(counts.matching);
    const text=counts.missing+counts.extra===0?'この むきの 図は おなじだよ。':'たりない マス '+counts.missing+'こ、はみだした マス '+counts.extra+'こ。';
    if(count.textContent!==text)count.textContent=text;
    for(const b of container.querySelectorAll<HTMLButtonElement>('[data-reconstruction-compare-view]'))b.setAttribute('aria-pressed',String(b.dataset.reconstructionCompareView===comparisonView));
    container.querySelectorAll<HTMLButtonElement>('[data-reconstruction-compare-cell]').forEach((button,i)=>{
      const c=cards[i];button.dataset.status=c.status;button.setAttribute('aria-pressed',String(i===comparisonCell));
      button.setAttribute('aria-label','上から'+(c.row+1)+'、左から'+(c.column+1)+'マス、'+CELL_LABELS[c.status]);
      button.querySelector('span')!.textContent=CELL_SYMBOLS[c.status];
    });
    get('[data-reconstruction-ray-note]').textContent=selected?
      'この マスに かさなる いまの つみきは '+selected.blocks.length+'こ。'+(comparisonView==='top'?'しるしの ばしょ':'しるしの 3か所の 下から '+(selected.v+1)+'だんめ')+'を 見てみよう。':
      'しらべたい マスを えらぼう。';
  }
  const say = (message: string, success = false) => {
    get('#reconstruction-feedback').textContent = message;
    get('#reconstruction-feedback').classList.toggle('success', success);
    context.onNarrate?.(message);
  };
  const remember = () => drafts.set(current().id, clone(blocks));
  const clearProjectionStatus = () => {
    container.querySelectorAll<HTMLElement>('[data-reconstruction-projection]').forEach((card) => {
      card.classList.remove('is-match', 'is-mismatch');
      card.querySelector<HTMLElement>('[data-projection-status]')!.textContent = '';
    });
    get('#reconstruction-next').hidden = true;
    get('[data-practice-entry]').hidden = true;
  };
  const renderModel = () => {
    scene.setBlocks(blocks);
    get('#reconstruction-count').textContent = `${blocks.length}こ`;
    get('[data-reconstruction-instruction]').textContent = action==='remove'
      ? 'タップで いちばん上を とろう'
      : view==='front'||view==='side' ? 'あいたマスは「上」から つもう' : 'ゆかや つみきを タップしよう';
    for (const direction of RECONSTRUCTION_VIEWS) {
      const cells = projectBlocks(blocks, direction);
      const live = get(`[data-reconstruction-live="${direction}"]`);
      live.innerHTML = projectionSvg(cells, direction, 'live');
      live.setAttribute('aria-label', 'いま。' + describeProjection(cells,direction));
    }
    get('#reconstruction-mine').setAttribute('aria-label', `あなたの建物。${blocks.length}このブロック。えらんだ向きは${VIEW_NAMES[view]}です。`);
    get<HTMLButtonElement>('#reconstruction-undo').disabled = history.length === 0;
    get<HTMLButtonElement>('#reconstruction-clear').disabled = blocks.length === 0;
    const grid = get('.reconstruction-grid');
    if (!grid.children.length) grid.innerHTML = Array.from({ length: 9 }, (_, index) => `<button type="button" class="button reconstruction-cell ${index === 0 ? 'reconstruction-origin' : ''}" data-reconstruction-column="${index}"><span>${index === 0 ? '★' : '·'}</span><strong>0</strong></button>`).join('');
    Array.from(grid.children).forEach((node, index) => {
      const button = node as HTMLButtonElement;
      const x = index % 3, z = Math.floor(index / 3), height = columnHeight(blocks, x, z);
      button.querySelector('strong')!.textContent = String(height);
      button.setAttribute('aria-label', `${['奥', 'まんなか', '手前'][z]}の${['左', 'まんなか', '右'][x]}、高さ${height}。${action === 'add' ? 'ひとつ積む' : 'いちばん上を取る'}`);
    });
    renderComparison();
  };
  const renderPicker = () => {
    get('.reconstruction-missions').innerHTML = RECONSTRUCTION_TASKS.map((task, index) => `<button type="button" class="button button-soft" data-reconstruction-task="${index}" aria-pressed="${index === taskIndex}">${index + 1}. ${task.label}${awarded.has(task.id) ? ' ✓' : ''}</button>`).join('');
  };
  const loadTask = (index: number) => {
    taskIndex = index;
    context.onTaskOpen?.('reconstruction-' + current().id);
    blocks = clone(drafts.get(current().id) ?? []);
    history = [];
    action = 'add';
    hintOpen = false;
    comparisonView='front';comparisonCell=null;
    view = 'diagonal';
    get('.task-title').textContent = current().label;
    get('.task-description').textContent = current().description;
    get('#reconstruction-hint-copy').textContent = current().hint;
    get('#reconstruction-hint-copy').hidden = true;
    get('#reconstruction-hint').setAttribute('aria-expanded', 'false');
    get('.reconstruction-projections').innerHTML = RECONSTRUCTION_VIEWS.map(direction => {
      const goal = current().projections[direction];
      return `<section class="reconstruction-projection" data-reconstruction-projection="${direction}">
        <h3>${VIEW_NAMES[direction]}</h3>
        <div role="img" aria-label="見本。${describeProjection(goal,direction)}">${projectionSvg(goal,direction,'goal')}</div>
        <div role="img" data-reconstruction-live="${direction}"></div>
        <span data-projection-status></span>
      </section>`;
    }).join('');
    container.querySelectorAll<HTMLElement>('[data-reconstruction-action]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.reconstructionAction === action)));
    container.querySelectorAll<HTMLElement>('[data-reconstruction-view]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.reconstructionView === view)));
    scene.setView(view);
    renderPicker(); renderModel(); clearProjectionStatus();
    get('#reconstruction-feedback').textContent='';
    context.onNarrate?.(`${current().label}。${current().description}`);
  };
  const edit = (index: number) => {
    const next = editColumn(blocks, index % 3, Math.floor(index / 3), action);
    if (next.length === blocks.length) { say(action === 'add' ? '３だんまで積めるよ。別の場所も考えよう。' : 'この場所にはブロックがないよ。'); return; }
    history.push(clone(blocks)); if (history.length > 60) history.shift();
    blocks = next;
    renderModel(); remember(); clearProjectionStatus();
    const x=index%3, z=Math.floor(index/3);
    const place = index === 4 ? 'まんなか' : `${['おく','中央','手前'][z]}の${['左','まんなか','右'][x]}`;
    say(`${place}、${columnHeight(blocks,x,z)}だん`);
  };
  const check = () => {
    const result = validateReconstruction(blocks, current());
    for (const direction of RECONSTRUCTION_VIEWS) {
      const card = get(`[data-reconstruction-projection="${direction}"]`);
      const matches = result.views[direction].matches;
      card.classList.toggle('is-match', matches);
      card.classList.toggle('is-mismatch', !matches);
      card.querySelector<HTMLElement>('[data-projection-status]')!.textContent = matches ? '✓ 同じ' : '△ あと少し';
    }
    if (!result.valid) { say('まずは、場所をえらんでブロックを積もう。下からつくると、しっかりした建物になるよ。'); return; }
    if (!result.matches) {
      const wrongViews = RECONSTRUCTION_VIEWS.filter((direction) => !result.views[direction].matches);
      say(`${wrongViews.map((direction) => VIEW_NAMES[direction]).join('・')}の図がまだちがうよ。見る向きを変えて、形を見くらべよう。`);
      return;
    }
    context.onComplete(`reconstruction-${current().id}`, `${current().label}を図からつくった`);
    if (!awarded.has(current().id)) {
      awarded.add(current().id);
      renderPicker();
    }
    get('#reconstruction-next').hidden = taskIndex === RECONSTRUCTION_TASKS.length - 1;
    const entry=get<HTMLAnchorElement>('[data-practice-entry]');
    entry.href='#task/reconstruction-'+current().id+'?view=check&seed=0';
    entry.hidden=false;
    const note = current().id === 'square' ? 'こたえは、ひとつとはかぎらないよ。' : '';
    say('できた！ ３つの図と同じ見え方だね。' + note, true);
  };

  container.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('button');
    if (!button || !container.contains(button)) return;
    if(button.disabled)return;
    if(button.hasAttribute('data-reconstruction-compare')){comparisonOpen=!comparisonOpen;comparisonCell=null;renderComparison();if(comparisonOpen)focus('[data-reconstruction-compare-view="'+comparisonView+'"]');}
    else if(button.hasAttribute('data-reconstruction-compare-close')){comparisonOpen=false;comparisonCell=null;renderComparison();focus('[data-reconstruction-compare]');}
    else if(button.dataset.reconstructionCompareView){comparisonView=button.dataset.reconstructionCompareView as BlockView;comparisonCell=null;renderComparison();}
    else if(button.dataset.reconstructionCompareCell!==undefined){comparisonCell=Number(button.dataset.reconstructionCompareCell);renderComparison();}
    else if(button.hasAttribute('data-reconstruction-ray-clear')){comparisonCell=null;renderComparison();}
    else if(button.hasAttribute('data-reconstruction-ray-go')){focus('[data-reconstruction-column][data-reconstruction-ray="true"]');}
    else if(button.hasAttribute('data-reconstruction-compare-return')){focus(comparisonCell===null?'[data-reconstruction-compare-view="'+comparisonView+'"]':'[data-reconstruction-compare-cell="'+comparisonCell+'"]');}
    else if(button.hasAttribute('data-reconstruction-align')){get<HTMLButtonElement>('[data-reconstruction-view="'+comparisonView+'"]').click();}
    else if(button.hasAttribute('data-reconstruction-3d')){if(rendererMode!=='3d')switchScene('3d');}
    else if(button.hasAttribute('data-reconstruction-2d')){if(rendererMode!=='2d')switchScene('2d');}
    else if(button.dataset.reconstructionZoom){scene.zoomBy(button.dataset.reconstructionZoom==='in'?1.2:1/1.2);}
    else if(button.hasAttribute('data-reconstruction-reset-view')){scene.resetZoom();get<HTMLButtonElement>('[data-reconstruction-view="diagonal"]').click();}
    else if (button.dataset.reconstructionColumn !== undefined) edit(Number(button.dataset.reconstructionColumn));
    else if (button.dataset.reconstructionAction) {
      action = button.dataset.reconstructionAction as ColumnAction;
      container.querySelectorAll<HTMLElement>('[data-reconstruction-action]').forEach((item) => item.setAttribute('aria-pressed', String(item.dataset.reconstructionAction === action)));
      renderModel(); say(action === 'add' ? '＋ つむ' : '− とる');
    } else if (button.dataset.reconstructionView) {
      view = button.dataset.reconstructionView as ConstructionView;
      scene.setView(view); renderModel();
      container.querySelectorAll<HTMLElement>('[data-reconstruction-view]').forEach((item) => item.setAttribute('aria-pressed', String(item.dataset.reconstructionView === view)));
      say(`${VIEW_NAMES[view]}から見た形と、図を見くらべよう。`);
    } else if (button.dataset.reconstructionTask !== undefined) loadTask(Number(button.dataset.reconstructionTask));
    else if (button.id === 'reconstruction-undo') {
      blocks = history.pop() ?? blocks; renderModel(); remember(); clearProjectionStatus(); say('ひとつ前にもどしたよ。');
    } else if (button.id === 'reconstruction-clear') {
      history.push(clone(blocks)); blocks = []; renderModel(); remember(); clearProjectionStatus(); say('からっぽにしたよ。「もどす」で戻せるよ。');
    } else if (button.id === 'reconstruction-check') check();
    else if (button.id === 'reconstruction-next') loadTask(taskIndex + 1);
    else if (button.id === 'reconstruction-hint') {
      hintOpen = !hintOpen; get('#reconstruction-hint-copy').hidden = !hintOpen; button.setAttribute('aria-expanded', String(hintOpen));
      if (hintOpen) context.onNarrate?.(current().hint);
    }
  }, { signal: abort.signal });
  loadTask(Math.max(0, RECONSTRUCTION_TASKS.findIndex(item => 'reconstruction-' + item.id === context.initialTaskId)));
  return () => { remember(); abort.abort(); scene.dispose(); container.replaceChildren(); };
}
