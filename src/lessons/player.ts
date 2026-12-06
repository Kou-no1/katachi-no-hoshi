import { EXAMPLES, LESSON_TASKS, LESSON_THEMES, type ThemeId } from './catalog';
import { question } from './questions';
import { sceneSvg } from './scenes';
import { answerDraft } from '../shared/answer-draft';
import { baseText } from '../shared/furigana';
import './player.css';

interface LessonContext {
  daily?: boolean;
  onOpen: (id: string) => void;
  onResult: (
    id: string,
    correct: boolean,
    supported: boolean,
    answer?: string,
    hintLevel?: number,
    confidence?: Confidence
  ) => void;
  onSupport?: (id: string, hintLevel: number) => void;
  startAtTest?: boolean;
  onRead: (text: string) => void;
  onNavigate: (id: string, startAtQuestion?: boolean) => void;
}
type Step = 'intro' | 'predict' | 'move' | 'reason' | 'test' | 'done';
type Confidence = 'sure' | 'unsure' | 'difficult';

function confidenceValue(value: unknown): Confidence | undefined {
  return value === 'sure' || value === 'unsure' || value === 'difficult' ? value : undefined;
}

const names: Record<Step, string> = {
  intro: 'まず、図を みよう',
  predict: '予想する',
  move: '動かす',
  reason: 'わけを 考える',
  test: 'べつの 図で ためす',
  done: 'たしかめたこと',
};
const motionCaptions: Record<ThemeId, [string, string, string]> = {
  P08: [
    'O と ●を みよう。',
    'O は うごかない。●が えんに そって まわる。',
    '●の ばしょを もとの 図と くらべよう。',
  ],
  P09: [
    'てんせんが おりめ。',
    'おりめに そって かみを おっている ところ。',
    'おりめの むこうに、もとの 点が かさなる。',
  ],
  P10: [
    'やじるしが かおの むき。',
    'ひとの からだを もとに、ての むきを たしかめよう。',
    'のばした てが さす もじを みよう。',
  ],
  P13: [
    'ちずの すうじは、つみきの たかさ。',
    'みる むきを かえると、マスが かさなっていく。',
    'おなじ ばしょに かさなった マスは ひとつに みえる。',
  ],
  E09: [
    '○から めもりを よむ。',
    'もとの へんを とめて、もう いちほうを ひらこう。',
    '○が 0° に なる めもりで よもう。',
  ],
  E10: [
    'X の むきを おぼえよう。',
    'てんせんは X と おなじ むき。',
    'てんせんに かさなるか、ちょっかくに まじわるか みよう。',
  ],
  E08: [
    'となりあう へんと かくに ちゅうもく。',
    'かたちを くずさず、ずごと まわす。',
    'かたむけても、へんの ながさや ちょっかくは かわらない。',
  ],
  E12: [
    'L じを ふたつの しかくに わけよう。',
    'うえの しかくを ずらそう。マスの こすうは かわらない。',
    'ふたつの しかくの ひろさを たすと、もとの ひろさになる。',
  ],
  E11: [
    'はこを ひらいた ず。もじが めんの めじるし。',
    'となりの めんどうしは、おりめを はなれない。',
    'はこになった めんの むきと、むかいの めんを くらべよう。',
  ],
};
const firstLook: Record<ThemeId, [string, string]> = {
  P08: ['まんなかの O と、まわる 点を さがそう。', '点の ばしょを えらぶ'],
  P09: ['おりめの てんせんと、うつす 点を さがそう。', 'うつる ばしょを えらぶ'],
  P10: ['やじるしを みて、ひとの むきを たしかめよう。', '手の むきを えらぶ'],
  P13: ['ちずの すうじを みよう。すうじは、かさねた つみきの かずだよ。', 'みえかたを えらぶ'],
  E08: ['四つの へんと 角を みよう。小さな 四角は 直角の しるしだよ。', '形の なまえを えらぶ'],
  E09: ['ぶんどきの 0° と、そこを とおる へんを さがそう。', '角度を えらぶ'],
  E10: ['もとの 線 X は、どちらを むいているかな。', '線を えらぶ'],
  E11: ['ひらいた 箱の 面に ついた もじを みよう。', '面を えらぶ'],
  E12: ['L じの 形の なかに ある マスを かぞえよう。', '広さを えらぶ'],
};
function button(action: string, text: string, primary = false) {
  return (
    '<button type="button" class="button ' +
    (primary ? 'button-primary' : 'button-soft') +
    '" data-ls="' +
    action +
    '">' +
    text +
    '</button>'
  );
}

export function mountLesson(container: HTMLElement, taskId: string, ctx: LessonContext): () => void {
  const task = LESSON_TASKS.find((t) => t.id === taskId);
  if (!task) throw new Error('Unknown lesson task');
  const theme = LESSON_THEMES.find((t) => t.id === task.themeId)!;
  const practice = EXAMPLES[theme.id],
    practiceQ = question(practice, 1);
  const assessment = question(task.model, Number(task.id.slice(-2)));
  const draft = answerDraft({ id: taskId, version: task.version, daily: ctx.daily }, (stored) => {
    if (!stored || typeof stored !== 'object') return;
    const value = stored as { choice?: unknown; confidence?: unknown; hintLevel?: unknown };
    const choice = typeof value.choice === 'string' && assessment.choices.includes(value.choice)
      ? value.choice : undefined;
    const confidence = confidenceValue(value.confidence);
    const hintLevel = value.hintLevel === 1 || value.hintLevel === 2 ? value.hintLevel : 0;
    if (choice || confidence || hintLevel) return { choice, confidence, hintLevel };
  });
  const saved = draft.read();
  const tasks = LESSON_TASKS.filter((t) => t.themeId === theme.id);
  const next = tasks[tasks.indexOf(task) + 1];
  const prereq = LESSON_TASKS.find((t) => t.themeId === theme.prerequisiteIds[0]);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const abort = new AbortController();
  let step: Step = 'intro',
    progress = 0,
    frame = 0,
    speed = 1,
    playing = false;
  let prediction: string | undefined, reasonChosen: number | undefined, choice = saved?.choice;
  let feedback = '',
    hintLevel = saved?.hintLevel ?? 0,
    opened = false,
    answered = false;
  let confidence = saved?.confidence;
  const reasonIndex = (Number(task.id.slice(-2)) + theme.id.length) % 2;
  const reasons =
    reasonIndex === 0 ? [theme.reason, theme.misconception] : [theme.misconception, theme.reason];
  const el = <E extends HTMLElement = HTMLElement>(selector: string) =>
    container.querySelector<E>(selector)!;
  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    playing = false;
    const play = container.querySelector<HTMLButtonElement>('[data-ls="play"]');
    if (play) play.textContent = 'うごかす';
  }
  function renderFrame() {
    const isTest = step === 'test' || step === 'done';
    const phase = step === 'move' ? progress : step === 'reason' ? 1 : 0;
    el('.ls-picture').innerHTML = sceneSvg(
      isTest ? task!.model : practice,
      phase,
      step !== 'move',
      isTest ? assessment.description : practiceQ.description
    );
    if (step === 'move') {
      const caption = motionCaptions[theme.id][progress === 0 ? 0 : progress < 1 ? 1 : 2];
      if (el('.ls-caption').dataset.caption !== caption) {
        el('.ls-caption').textContent = caption;
        el('.ls-caption').dataset.caption = caption;
      }
      el<HTMLInputElement>('[data-ls-range]').value = String(Math.round(progress * 100));
      el('output').textContent = Math.round(progress * 100) + '%';
    }
  }
  function animate() {
    if (playing) {
      pause();
      return;
    }
    if (progress >= 1) progress = 0;
    if (reduced) {
      progress = 1;
      renderFrame();
      return;
    }
    playing = true;
    el('[data-ls="play"]').textContent = 'とめる';
    let last = performance.now();
    const tick = (now: number) => {
      progress = Math.min(1, progress + ((now - last) * speed) / 4800);
      last = now;
      renderFrame();
      if (progress < 1) frame = requestAnimationFrame(tick);
      else pause();
    };
    frame = requestAnimationFrame(tick);
  }

  function optionButtons(options: string[], selected?: string) {
    return options
      .map(
        (v, i) =>
          '<button type="button" class="button" data-option="' +
          i +
          '" aria-pressed="' +
          (selected === v) +
          '">' +
          v +
          '</button>'
      )
      .join('');
  }
  function change(nextStep: Step) {
    pause();
    step = nextStep;
    feedback = '';
    if (step === 'test' && !opened) {
      opened = true;
      ctx.onOpen(taskId);
      if (hintLevel) ctx.onSupport?.(taskId, hintLevel);
    }
    render();
    el<HTMLElement>('.ls-step-title').focus({ preventScroll: true });
  }
  function saveDraft() {
    if (choice || confidence || hintLevel) draft.save({ choice, confidence, hintLevel });
    else draft.clear();
  }
  function render() {
    const test = step === 'test' || step === 'done';
    const q = test ? assessment : practiceQ;
    let instructions: string, side: string, bottom: string;
    switch (step) {
      case 'intro':
        instructions = firstLook[theme.id][0];
        side = button('predict', firstLook[theme.id][1], true) + button('read', 'よみあげ');
        bottom =
          '<details><summary>やりかたを もっと みる</summary><p>' + theme.introduction +
          '</p><p>' + theme.realActivity + '</p></details>' +
          button('test', 'れんしゅうを とばして 問題へ');
        break;
      case 'predict':
        instructions = practiceQ.prompt;
        side = optionButtons(q.choices, prediction);
        bottom =
          button('intro', 'もどる') +
          button('move', prediction ? 'うごかして たしかめる' : 'まだ わからない・うごかす', true);
        break;
      case 'move':
        instructions = prediction
          ? 'あなたの 予想は「' + prediction + '」。動かして くらべよう。'
          : '図を 動かして、かわるところを みよう。';
        side =
          '<label>うごき <output></output><input type="range" data-ls-range min="0" max="100" step="1" aria-label="うごきの すすみぐあい"></label>' +
          button('back-frame', 'ひとつ もどる') +
          button('next-frame', 'ひとつ すすむ') +
          button('play', 'うごかす', true) +
          '<label>はやさ<select data-ls-speed><option value="0.5">0.5 ×</option><option value="1">1 ×</option><option value="1.5">1.5 ×</option></select></label>';
        bottom = '<p class="ls-caption"></p>' + button('reason', 'わけを 考える', true);
        break;
      case 'reason':
        instructions = practiceQ.explanation + ' どうして そう いえるかな？';
        side = button('move', '図に もどる') + button('read', 'よんで');
        bottom =
          optionButtons(reasons, reasonChosen === undefined ? undefined : reasons[reasonChosen]) +
          button('test', 'べつの 図で ためす', true);
        break;
      case 'test':
        instructions = q.prompt;
        side = optionButtons(q.choices, choice);
        bottom =
          '<p>こたえを ひとつ えらんで、「こたえあわせ」を おそう。</p>' +
          (task!.model.kind === 'quad' ||
          task!.model.kind === 'area' ||
          (task!.model.kind === 'angle' && task!.model.query === 'sum')
            ? '<p>' + q.description + '</p>'
            : '') +
          '<label class="ls-confidence">いまの きもち（えらんでも いいよ）<select data-confidence>' +
          '<option value="">えらばない</option><option value="sure">わかった</option><option value="unsure">すこし ふあん</option><option value="difficult">まだ むずかしい</option></select></label>' +
          (hintLevel ? '<p class="hint">' + q.hints[hintLevel - 1] + '</p>' : '') +
          button('hint', hintLevel === 1 ? 'もうひとつ ヒント' : 'ヒント') +
          button('check', 'こたえあわせ', true) +
          button('read', 'よんで');
        break;
      case 'done':
        instructions = assessment.explanation;
        side = button('read', 'よんで');
        bottom =
          '<p>たしかめた こたえ：' +
          assessment.answer +
          '</p>' +
          (ctx.daily
            ? '<a class="button button-primary" data-journey-next href="#daily/start">きょうの おだいを つづける</a>'
            : next ? button('next', 'つぎの 図へ', true) : '') +
          button('practice', ctx.daily ? 'この 図を はじめから れんしゅう' : 'れんしゅうに もどる');
        break;
    }
    if (step === 'move' || step === 'predict') {
      if (practice.kind === 'quad' || practice.kind === 'area')
        instructions += ' ' + practiceQ.description;
    }
    const number = Object.keys(names).indexOf(step) + 1;
    container.innerHTML =
      '<section class="panel ls-lesson"><header><p class="ls-path">' +
      theme.title +
      ' · ' +
      number +
      ' / 6</p><h2 class="ls-step-title" tabindex="-1">' +
      names[step] +
      '</h2><p class="ls-prompt">' +
      instructions +
      '</p></header>' +
      '<div class="ls-workspace"><div class="ls-figure"><div class="ls-picture"></div>' +
      button('enlarge', 'ずを おおきく') +
      '</div><aside class="ls-controls" aria-label="図と こたえの 操作">' +
      side +
      '</aside></div>' +
      '<dialog class="ls-zoom" aria-label="おおきな ず"><div class="ls-zoom-picture"></div>' +
      button('close-zoom', 'とじる') +
      '</dialog>' +
      '<div class="ls-action">' +
      bottom +
      '</div><p class="ls-feedback" role="status"></p>' +
      '<details><summary>図を ことばで よむ</summary><p>' +
      q.description +
      '</p></details>' +
      (prereq ? '<div class="ls-return">' + button('prereq', 'つながる れんしゅうへ') + '</div>' : '') +
      '</section>';
    if (step === 'move') el<HTMLSelectElement>('[data-ls-speed]').value = String(speed);
    if (step === 'test') {
      el<HTMLSelectElement>('[data-confidence]').value = confidence ?? '';
      el<HTMLButtonElement>('[data-ls="check"]').disabled = !choice;
      el<HTMLButtonElement>('[data-ls="hint"]').disabled = hintLevel >= 2;
    }
    el('.ls-feedback').textContent = feedback;
    renderFrame();
  }

  container.addEventListener(
    'input',
    (e) => {
      const input = e.target as HTMLInputElement;
      if (input.matches('[data-ls-range]')) {
        pause();
        progress = Number(input.value) / 100;
        renderFrame();
      }
    },
    { signal: abort.signal }
  );
  container.addEventListener(
    'change',
    (e) => {
      const select = e.target as HTMLSelectElement;
      if (select.matches('[data-ls-speed]')) {
        pause();
        speed = Number(select.value);
      }
      if (select.matches('[data-confidence]')) {
        confidence = confidenceValue(select.value);
        saveDraft();
      }
    },
    { signal: abort.signal }
  );
  container.addEventListener(
    'click',
    (e) => {
      const target = (e.target as Element).closest<HTMLButtonElement>('button');
      if (!target || target.disabled) return;
      if (target.dataset.option !== undefined) {
        const i = Number(target.dataset.option);
        if (step === 'predict') {
          prediction = practiceQ.choices[i];
          el('[data-ls="move"]').textContent = 'うごかして たしかめる';
        }
        if (step === 'test') {
          choice = assessment.choices[i];
          saveDraft();
          el<HTMLButtonElement>('[data-ls="check"]').disabled = false;
        }
        if (step === 'reason') {
          reasonChosen = i;
          el('.ls-feedback').textContent =
            i === reasonIndex
              ? 'その わけで せつめいできるね。'
              : 'もういちど ほかの わけと くらべよう。';
        }
        container
          .querySelectorAll<HTMLButtonElement>('[data-option]')
          .forEach((b) => b.setAttribute('aria-pressed', String(target === b)));
        return;
      }
      switch (target.dataset.ls) {
        case 'intro':
        case 'predict':
        case 'move':
        case 'reason':
        case 'test':
          change(target.dataset.ls);
          break;
        case 'read':
          ctx.onRead(
            [
              baseText(el('.ls-prompt')),
              (step === 'test' || step === 'done' ? assessment : practiceQ).description,
            ].join(' ')
          );
          break;
        case 'enlarge': {
          pause();
          el('.ls-zoom-picture').replaceChildren(el('.ls-picture svg').cloneNode(true));
          el<HTMLDialogElement>('.ls-zoom').showModal();
          break;
        }
        case 'close-zoom':
          el<HTMLDialogElement>('.ls-zoom').close();
          break;
        case 'play':
          animate();
          break;
        case 'back-frame':
        case 'next-frame':
          pause();
          progress = Math.max(
            0,
            Math.min(1, progress + (target.dataset.ls === 'next-frame' ? 0.25 : -0.25))
          );
          renderFrame();
          break;
        case 'hint':
          hintLevel = Math.min(2, hintLevel + 1);
          ctx.onSupport?.(taskId, hintLevel);
          saveDraft();
          render();
          el(hintLevel >= 2 ? '[data-option]' : '[data-ls="hint"]').focus();
          break;
        case 'check':
          if (!choice || answered) return;
          answered = choice === assessment.answer;
          ctx.onResult(taskId, answered, hintLevel > 0, choice, hintLevel, confidence);
          if (answered) {
            draft.clear();
            change('done');
          } else {
            feedback = 'もういちど 図と こたえを くらべよう。';
            el('.ls-feedback').textContent = feedback;
            choice = undefined;
            saveDraft();
            container
              .querySelectorAll('[data-option]')
              .forEach((b) => b.setAttribute('aria-pressed', 'false'));
            target.disabled = true;
          }
          break;
        case 'practice':
          ctx.onNavigate(taskId);
          break;
        case 'next':
          if (next) ctx.onNavigate(next.id, true);
          break;
        case 'prereq':
          if (prereq) ctx.onNavigate(prereq.id);
          break;
      }
    },
    { signal: abort.signal }
  );
  if (ctx.startAtTest || saved) change('test');
  else render();
  return () => {
    pause();
    abort.abort();
    container.replaceChildren();
  };
}
