# python3 tools/bake.py  (serve the repo on port 8099 first)
import base64, pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); pg = b.new_page()
    pg.goto('http://127.0.0.1:8099/'); pg.wait_for_function('window.RC&&RC.G.mode', timeout=120000); pg.evaluate('RC.G.manual=true')
    r = pg.evaluate("import('/tools/bake.js').then(m => m.bake())"); d = base64.b64decode(r.pop('data')); print(r)
    (pathlib.Path(__file__).parent.parent / 'assets/bodies.bin').write_bytes(d); b.close()
