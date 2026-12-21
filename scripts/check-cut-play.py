"""Standalone Chromium test. Requires tsc, Python Playwright and Chromium."""
from pathlib import Path
from tempfile import TemporaryDirectory
from subprocess import run
from shutil import which
from playwright.sync_api import sync_playwright

with TemporaryDirectory() as out:
    run(['tsc','--strict','--target','es2022','--module','esnext','--outDir',out,'src/portal/cut-play.ts'],check=True)
    js = (Path(out)/'cut-play.js').read_text().replace("import './cut-play.css';",'').replace('export function','function')
css = Path('src/portal/cut-play.css').read_text()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for width in [320,390,768,1280]:
        p = browser.new_page(viewport={'width': width, 'height': 800},has_touch=True,
                             forced_colors='active' if width==320 else 'none')
        errors = []
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.set_content('<style>*{box-sizing:border-box}html{font-size:20px}'+css+'</style><main></main>')
        p.add_script_tag(content=js+"""
          const ctl = new AbortController(), host = document.querySelector('main');
          host.innerHTML = cutPlay() + '<button data-hero-start>かたちを えらぶ</button>';
          mountCutPlay(host,ctl.signal);
        """)
        board = p.locator('[data-cut-board]')
        def check(n):
            assert p.locator('.cut-play').get_attribute('data-step')==str(n)
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert p.locator('[data-again]').is_visible()==(n==2)
        def drag(x,y,end_x,end_y):
            b = p.locator('svg').bounding_box()
            p.mouse.move(b['x']+b['width']*x/360,b['y']+b['height']*y/182)
            p.mouse.down()
            p.mouse.move(b['x']+b['width']*end_x/360,b['y']+b['height']*end_y/182,steps=4)
            p.mouse.up()
        for w in [72,48,84]:
            check(0)
            cut = 80+w/2
            drag(240,42,240,158)
            check(0)
            drag(cut,25,cut,152)
            check(1)
            drag(cut-15,117,cut+40,117)
            check(1)
            drag(cut-15,117,cut+185,117)
            check(2)
            # Compare rendered polygons with the rectangle and check area independently.
            assert p.evaluate("""() => {
              const body = document.querySelector('[data-body]');
              const piece = document.querySelector('[data-piece] path');
              const points = el => [...el.getAttribute('d').matchAll(/-?[0-9]+/g)].map(m=>Number(m[0]));
              const [x,y,b,d,h,left] = points(body);
              const [a,t,w,u] = points(piece);
              const shift = piece.parentNode.transform.baseVal[0].matrix.e;
              return left===x && x===a+w && u===y && t===y+h && a+shift===x+b+d &&
                a+w+shift===x+b && (2*b+d)*h/2+w*(t-u)/2===200*116;
            }""")
            p.locator('[data-again]').tap()
        board.tap()
        check(1)
        board.tap()
        check(2)
        p.locator('[data-again]').press('Enter')
        check(0)
        board.press('Space')
        check(1)
        board.press('Enter')
        check(2)
        p.locator('[data-finish]').click()
        assert not board.is_visible() and p.locator('[data-hero-start]:focus').count()==1
        assert not errors, errors
        print(width,'OK')
        p.close()
    browser.close()
