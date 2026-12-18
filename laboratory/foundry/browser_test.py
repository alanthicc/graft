from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='msedge',headless=True,timeout=30000)
    try:
        page = browser.new_page(viewport={'width':1280, 'height':850})
        page.on('pageerror',lambda e: print('Browser error',e))
        page.goto(Path('.graft-local/slice/probe.html').resolve().as_uri(),wait_until='domcontentloaded')
        page.wait_for_function("document.title.startsWith('PASS') || document.title.startsWith('FAIL')")
        print(page.title())
        if not page.title().startswith('PASS'):
            raise RuntimeError(page.title())
        print(page.evaluate('diagnostics'))
        for mode in range(4):
            page.evaluate('(m)=>{foundryLab.mode=m;paint()}',mode)
            page.screenshot(path=f'.graft-local/mode{mode}.png',clip=dict(x=470,y=40,width=320,height=280))
        page.get_by_text('Collision overlay',exact=True).click()
        page.evaluate('paint()')
        page.screenshot(path='.graft-local/encounter.png')
        page.evaluate("""()=>{
            heavy.op=1;
            heavy.halves.L.x=heavy.x-62;heavy.halves.R.x=heavy.x+62;
            const p=stress.labPorts(heavy);
            if(p[2][0]!==heavy.x-53 || p[3][0]!==heavy.x+54) throw Error('dart ports');
            heavy.brk.L=true;heavy.halves.L.dead=true;
            if(stress.labBoxes(heavy).length!==2) throw Error('stale side');
            paint();
        }""")
        page.screenshot(path='.graft-local/damage.png',clip=dict(x=470,y=40,width=320,height=280))
    finally:
        browser.close()
