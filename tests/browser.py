"""Optional end-to-end checks for the two downloadable versions and API app."""

from contextlib import contextmanager
from datetime import datetime
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from threading import Thread
from time import sleep
from urllib.request import urlopen
from zipfile import ZipFile

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
# Group, plan within group, viewport width. The last case tests planning ahead.
CASES = [(0, 1, 320), (1, 1, 390), (2, 2, 1100), (2, 5, 390),
         (2, 0, 820), (1, 2, 420)]


@contextmanager
def servers(folder):
    with ZipFile(ROOT / 'SwipeWise-Publish.zip') as archive:
        assert archive.namelist() == ['index.html']
        page = archive.read('index.html')
        assert page == (ROOT / 'SwipeWise.html').read_bytes()
        (folder / 'index.html').write_bytes(page)
    handler = partial(SimpleHTTPRequestHandler, directory=str(folder))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        port = os.getenv('TEST_PORT', '8019')
        api = 'http://127.0.0.1:' + port
        args = [sys.executable, '-m', 'uvicorn', 'backend.main:app',
                '--port', port, '--log-level', 'error']
        env = dict(os.environ, SWIPEWISE_DB=str(folder.parent / 'test.sqlite3'))
        proc = subprocess.Popen(args, cwd=ROOT, env=env)
        try:
            for _ in range(100):
                if proc.poll() is not None:
                    raise RuntimeError('Could not start the API. Try a different TEST_PORT.')
                try:
                    with urlopen(api + '/api/plans', timeout=1) as response:
                        assert response.status == 200
                    break
                except OSError:
                    sleep(0.1)
            else:
                raise RuntimeError('The API did not start.')
            yield [api, (ROOT / 'SwipeWise.html').as_uri(),
                   f'http://127.0.0.1:{server.server_port}']
        finally:
            if proc.poll() is None:
                proc.terminate()
            proc.wait(timeout=10)
            server.shutdown()


def walk(browser, url, api, case):
    group, plan, width = CASES[case]
    points_only = case == 3
    demo = case == 5
    page = browser.new_page(viewport={'width': width, 'height': 800})
    page.set_default_timeout(6000)
    errors, calls = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('response', lambda r: calls.append(r.status) if '/api/' in r.url else None)
    day = '2026-12-28' if demo else '2027-02-17'
    page.clock.install(time=datetime.fromisoformat(day + 'T16:00:00+00:00'))
    page.goto(url)
    find = page.locator

    def click(name):
        page.get_by_role('button', name=name, exact=True).click()

    def check():
        assert page.evaluate('document.documentElement.scrollWidth') <= width
        assert not errors, errors

    check()
    assert find('.yearGrid button').count() == 3
    click('Where to pay')
    assert find('.listing').count() == 50
    click('Flex')
    find('input[type=search]').fill('Chipotle')
    assert find('.listing').count() == 1
    find('input[type=search]').fill('')
    click('Barnard points')
    assert find('.listing').count() == 4
    check()
    click('Close')
    find('.yearGrid button').nth(group).click()
    assert find('.sheet > .plans button').count() == [3, 8, 6][group]
    find('.sheet > .plans button').nth(plan).click()
    if case == 4:
        find('select[name=reset]').select_option('1')
    find('form button').click()
    if demo:
        click('Try a demo')
    if not points_only:
        find('.recharts-surface').first.wait_for()
    check()
    click('+ Log a purchase' if points_only else '+ Log a meal')
    find('dialog select').first.select_option('points' if group == 2 else 'flex')
    if group == 2:
        assert find('select[name=place] option').count() == 5
    else:
        find('select[name=place]').select_option('Chipotle')
    find('dialog input').fill('3.49')
    click('Save purchase')
    assert '3.49' in find('.entry').inner_text()
    if demo:
        click('Exit demo')
        assert find('.entry').count() == 0
    else:
        page.reload()
        click('Undo')
        assert find('.entry').count() == 0
        if not points_only:
            click('+ Log a meal')
            click('Log 1 swipe')
            assert find('.entry').count() == 1
    check()
    if api and not points_only:
        assert calls and all(status == 200 for status in calls), calls
    else:
        assert not calls, calls
    page.close()


if __name__ == '__main__':
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        folder = Path(tmp) / 'site'
        folder.mkdir()
        browser = pw.chromium.launch(executable_path=os.getenv('CHROME_PATH'))
        with servers(folder) as versions:
            for label, link in zip(['API', 'Offline', 'Static'], versions):
                for case in range(len(CASES)):
                    walk(browser, link, label == 'API', case)
                    print(f'{label} · scenario {case + 1} passed', flush=True)
        browser.close()
