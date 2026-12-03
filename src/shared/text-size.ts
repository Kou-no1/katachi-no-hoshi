import './text-size.css';

const key = 'katachi-planet:text-size';
type TextSize = 'standard' | 'large';

export function mountTextSize(settings: HTMLElement) {
  const group = document.createElement('fieldset');
  group.className = 'reader-size';
  group.innerHTML = '<legend>もじの 大きさ</legend><div>' +
    '<button type="button" class="button" data-size="standard">ふつう</button>' +
    '<button type="button" class="button" data-size="large">大きい</button></div>';
  settings.prepend(group);

  function show(size: TextSize) {
    document.documentElement.dataset.textSize = size;
    group.querySelectorAll<HTMLButtonElement>('button').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.size === size));
    });
    settings.closest('#app')?.dispatchEvent(new Event('reading-preference'));
  }

  let size: TextSize = 'standard';
  try {
    if (localStorage.getItem(key) === 'large') size = 'large';
  } catch { /* Settings remain available for this visit. */ }
  show(size);
  group.addEventListener('click', (event) => {
    const choice = (event.target as Element).closest<HTMLButtonElement>('button')?.dataset.size;
    if (choice !== 'standard' && choice !== 'large') return;
    show(choice);
    try {
      localStorage.setItem(key, choice);
    } catch { /* The current view has already changed. */ }
  });
}
