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
        page.screenshot(path='.graft-local/encounter.png')
    finally:
        browser.close()
