"""Optional browser regression test. No physical camera, account or model required."""
from pathlib import Path
import sys
import tempfile
import threading
from playwright.sync_api import sync_playwright

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import serve
from tools.portable import build


def exercise(p):
    p.locator('#talk').click()
    p.locator('#line').fill("танцуй")
    p.locator('#send').click()
    p.locator('#panel').wait_for(state="hidden")
    assert 'Подвинь чай' in p.inner_text("#says")
    p.locator('#show').click()
    for i, count in enumerate([24,20,17,12]):
        p.locator('#tabs button').nth(i).click()
        assert p.locator('#choices button').count()==count
    p.locator('#choices button').last.click()
    p.locator('#drive').click()
    p.wait_for_timeout(300)
    vehicle=p.locator('#chassis')
    start=vehicle.get_attribute("transform")
    p.keyboard.down('ArrowUp')
    p.wait_for_timeout(350)
    p.keyboard.up('ArrowUp')
    assert start!=vehicle.get_attribute("transform")
    p.wait_for_timeout(150)
    assert '0%' in p.inner_text('#odometer')
    p.locator('#close').click()
    p.locator('#nap').click()
    assert p.locator('#nap').get_attribute('aria-pressed')=='true'
    p.locator('#stage').click()
    assert p.locator('#nap').get_attribute('aria-pressed')=='false'
    p.locator('#quiet').click()
    p.locator('#exitFocus').click()
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")


def run():
    with serve.create_server() as srv, tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
        threading.Thread(target=srv.serve_forever,daemon=True).start()
        url=f'http://127.0.0.1:{srv.server_port}/'
        portable=Path(tmp)/'LUMI-Pocket.html'
        portable.write_text(build(),encoding='utf-8')
        errors=[]
        try:
            with pw.chromium.launch(headless=True) as browser:
                for offline in [False,True]:
                    p=browser.new_page(viewport={"width":390,"height":844})
                    p.set_default_timeout(6000)
                    p.on('pageerror',lambda e: errors.append(str(e)))
                    p.context.set_offline(offline)
                    p.goto(portable.as_uri() if offline else url)
                    exercise(p)
                    if not offline:
                        p.wait_for_function("navigator.serviceWorker.controller!==null")
                        p.context.set_offline(True)
                        p.reload()
                        p.locator('#show').click()
                        assert p.locator('#choices button').count()==24
                    p.close()
            assert not errors,errors
        finally:
            srv.shutdown()
    print('Browser smoke tests passed')


if __name__=='__main__':
    run()
