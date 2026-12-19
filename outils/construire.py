#!/usr/bin/env python3
"""Assemble src/*.js dans dist/numerisation.js (un seul nom global : Numerisation), puis la page de démonstration et l'essai de vitesse."""
import glob, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); V = open(f'{R}/VERSION').read().strip()
corps = '\n'.join(open(f).read().rstrip() for f in sorted(glob.glob(f'{R}/src/*.js')))
js = f"/* Appli-numerisation {V} : recadrer, redresser, nettoyer des documents, en faire un PDF. Produit par outils/construire.py : ne pas modifier ici. */\nvar Numerisation = (function () {{\n  'use strict';\n  const Numerisation = {{ VERSION: '{V}' }};\n{corps}\n  return Numerisation;\n}})();\nif (typeof module !== 'undefined') module.exports = Numerisation;\n"
os.makedirs(f'{R}/dist', exist_ok=True); open(f'{R}/dist/numerisation.js', 'w').write(js)
deb = open(f'{R}/demo/debogage.js').read() if os.path.exists(f'{R}/demo/debogage.js') else ''
for src, dst in [('modele.html', 'index.html'), ('vitesse-modele.html', 'vitesse.html')]:
    if os.path.exists(f'{R}/demo/{src}'):
        page = open(f'{R}/demo/{src}').read().replace('/*MODULE*/', js.replace('</script', '<\\/script')).replace('/*DEBOGAGE*/', deb.replace('</script', '<\\/script')).replace('{{VERSION}}', V)
        open(f'{R}/demo/{dst}', 'w').write(page)
print('dist/numerisation.js', len(js) // 1024, 'Ko')
