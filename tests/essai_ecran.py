"""Écran joué comme au doigt, avec des documents inventés (python3 tests/scenes.py d'abord). PDF relu par poppler.
pip install playwright pillow numpy"""
import os, subprocess, sys, tempfile, json
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); CAP = f'{R}/tests/captures'; os.makedirs(CAP, exist_ok=True); SC = f'{R}/tests/scenes'
faux = []; T = tempfile.mkdtemp()
def ok(nom, c, d=''):
    if not c: faux.append(nom)
    print(('  ok  ' if c else 'FAUX  ') + nom + ('' if c else f' : {d}'))
DEBORDE = """()=>{const w=innerWidth,o=[];document.querySelectorAll('.nm *').forEach(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();if(!r.width||e.closest('svg')||s.position==='fixed')return;if(r.right>w+1||r.left<-1)o.push('sort '+(e.className||e.tagName)+' '+Math.round(r.right));
 if((e.tagName==='BUTTON'||e.tagName==='SELECT')&&(r.height<43.5||r.width<43.5))o.push('petit '+(e.textContent||e.tagName).slice(0,20)+' '+Math.round(r.width)+'x'+Math.round(r.height));
 if(e.tagName==='BUTTON'&&e.scrollWidth>e.clientWidth+1)o.push('coupé '+e.textContent.slice(0,20))});if(document.documentElement.scrollWidth>w)o.push('page large');return o}"""
F = [f'{SC}/{i}.jpg' for i in (0, 12, 8)]
with sync_playwright() as p:
    nav = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox'])
    for w, h in [(320, 640), (360, 740), (390, 844), (740, 360), (1280, 800)]:
        c = nav.new_context(viewport={'width': w, 'height': h}, is_mobile=w < 900, has_touch=w < 900, device_scale_factor=2 if w < 900 else 1, accept_downloads=True); g = c.new_page(); err = []; mauvais = []
        g.on('pageerror', lambda e: err.append(str(e))); g.goto('file://' + R + '/demo/index.html'); g.add_style_tag(content='[data-outil-debogage]{display:none!important}')
        def vu(nom): mauvais.extend(nom + ' ' + m for m in g.evaluate(DEBORDE)); g.screenshot(path=f'{CAP}/{w}-{nom}.png', full_page=True)
        def libre(): g.wait_for_function("()=>!document.querySelector('.nm-att')||document.querySelector('.nm-att').hidden", timeout=60000)
        g.wait_for_selector('[data-a=photo]'); vu('vide')
        if w == 360: g.locator('[data-a=mesure]').click(); g.wait_for_selector('[data-mesure] .nm-avis', timeout=60000); print('  ', g.locator('[data-mesure]').inner_text().replace(chr(10), ' ')); vu('mesure')
        g.locator('[data-e=images]').set_input_files(F[:2]); g.wait_for_selector('[data-a=valider]:enabled', timeout=60000); ok(f'{w} : photo 1 sur 2', 'Photo 1 sur 2' in g.locator('.nm-barre b').inner_text()); vu('recadrer')
        # tirer un coin, puis rétablir
        b = g.locator('.nm-scene canvas').bounding_box(); g.locator('[data-a=tout]').click(); g.evaluate('scrollTo(0,0)'); b = g.locator('.nm-scene canvas').bounding_box()
        av = g.evaluate("()=>{const c=document.querySelector('.nm-scene canvas');return c.toDataURL().length}")
        k = min((b['width'] - 44) / 3000, (b['height'] - 44) / 2250); g.mouse.move(b['x'] + (b['width'] - 3000 * k) / 2 + 4, b['y'] + (b['height'] - 2250 * k) / 2 + 4); g.mouse.down(); g.mouse.move(b['x'] + b['width'] / 2 - 10, b['y'] + b['height'] / 2 - 20, steps=5); g.screenshot(path=f'{CAP}/{w}-loupe.png'); g.mouse.up()
        ok(f'{w} : coin déplacé', g.evaluate("()=>document.querySelector('.nm-scene canvas').toDataURL().length") != av); g.locator('[data-a=auto]').click(); libre(); g.wait_for_timeout(400)
        g.locator('[data-o=aspect]').click(); g.wait_for_timeout(300); libre(); vu('aspect')
        g.locator('[data-f=nb]').click(); g.wait_for_timeout(200); libre(); g.locator('[data-a=valider]').click(); g.wait_for_function("()=>{const b=document.querySelector('.nm-barre b');return b&&b.textContent==='Photo 2 sur 2'&&!document.querySelector('[data-a=valider]').disabled}", timeout=60000); g.locator('[data-a=valider]').click(); g.wait_for_selector('.nm-pages', timeout=60000)
        g.locator('[data-e=photo]').set_input_files(F[2]); g.wait_for_selector('[data-a=valider]:enabled', timeout=60000); g.locator('[data-a=tourner]').click(); g.wait_for_timeout(700); g.locator('[data-a=valider]').click(); g.wait_for_selector('.nm-pages', timeout=60000); ok(f'{w} : trois pages', g.locator('.nm-pages li').count() == 3); vu('document')
        # retirer, annuler, déplacer
        g.locator('.nm-sup').first.click(); n = g.locator('.nm-pages li').count(); g.locator('.nm-info button').click(); ok(f'{w} : retirer puis annuler', n == 2 and g.locator('.nm-pages li').count() == 3)
        ids = g.evaluate("()=>[...document.querySelectorAll('.nm-pages li')].map(l=>l.dataset.id)"); g.evaluate("()=>document.querySelector('.nm-pages').scrollIntoView()"); a, z = [g.locator('.nm-pages li').nth(i).bounding_box() for i in (0, 1)]
        g.mouse.move(a['x'] + 60, a['y'] + 80); g.mouse.down(); g.wait_for_timeout(550); g.mouse.move(z['x'] + 60, z['y'] + 80, steps=4); g.mouse.up(); n2 = g.evaluate("()=>[...document.querySelectorAll('.nm-pages li')].map(l=>l.dataset.id)"); ok(f'{w} : page déplacée', n2 == [ids[1], ids[0], ids[2]], (ids, n2))
        # rouvrir une page, abandonner
        g.wait_for_timeout(450); g.locator('.nm-pg').first.click(); g.wait_for_selector('.nm-scene'); g.wait_for_timeout(500); vu('reouverte'); g.locator('[data-a=tout]').click(); ok(f'{w} : retour sans garder', g.evaluate('ecran.retour()') and g.locator('.nm-pages li').count() == 3)
        g.locator('[data-nom]').fill('Relevé atelier'); g.wait_for_timeout(200)
        with g.expect_download(timeout=90000) as d: g.locator('[data-x=pdf]').click()
        f = f'{T}/{w}.pdf'; d.value.save_as(f); i = subprocess.run(['pdfinfo', f], capture_output=True, text=True).stdout; ok(f'{w} : PDF de 3 pages A4 nommé', 'Pages:           3' in i and 'A4' in i and d.value.suggested_filename == 'Relevé atelier.pdf' and 'Relevé atelier' in i, i); ok(f'{w} : PDF sans erreur', subprocess.run(['pdftoppm', '-r', '60', '-png', f, f[:-4]], capture_output=True, text=True).stderr == '')
        poids = os.path.getsize(f)
        # l'appli se ferme : les pages reviennent
        g.reload(); g.wait_for_selector('.nm-pages', timeout=20000); ok(f'{w} : brouillon retrouvé ({poids // 1000} Ko)', g.locator('.nm-pages li').count() == 3 and g.locator('[data-nom]').input_value() == 'Relevé atelier')
        g.locator('[data-a=neuf]').click(); ok(f'{w} : nouveau document', g.locator('.nm-vide').count() == 1); ok(f'{w} : rien ne sort, cibles de 44 px', not mauvais, mauvais[:6]); ok(f'{w} : aucune erreur', not err, err[:3]); c.close()
    # sens de la photo (EXIF), lu par notre code
    im = Image.open(F[0]); e = im.getexif(); e[0x112] = 6; im.save(f'{T}/exif.jpg', exif=e); c = nav.new_context(viewport={'width': 390, 'height': 800}); g = c.new_page(); g.goto('file://' + R + '/demo/index.html'); ok('sens EXIF lu', g.evaluate('b=>Numerisation.sensExif(new Uint8Array(b))', list(open(f'{T}/exif.jpg', 'rb').read()[:4000])) == 6)
    g.evaluate("()=>{const s=CSS.supports;CSS.supports=(a,b)=>a==='image-orientation'?false:s.call(CSS,a,b)}"); nav.close()
print('\nProblèmes :', len(faux), faux); sys.exit(bool(faux))
