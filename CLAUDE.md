# Consignes pour Claude — Appli-numerisation

Prise de vue et traitement des documents. L'utilisateur écrit en français ; l'interface et la
documentation restent en français, tutoiement dans l'interface.

Aucune donnée réelle dans ce dépôt : pas de vrai document, pas de vraie facture, pas de
photo personnelle. La démo et les tests n'utilisent que des documents inventés.

## Où on en est

- Fait (0.1.0) : photo ou image, bords repérés, recadrage, redressement, rendus, pages, PDF.
- **La visée en direct n'est pas écrite, et c'est voulu.** D'abord mesurer la vitesse sur un
  Android 7 : bouton « Mesurer la vitesse de ce téléphone » sur l'écran vide. Sous 70 ms par
  image, la visée peut se faire dans la page ; au-delà de 160 ms, il faut la version native
  (CameraX + C++). Noter les mesures dans `docs/VITESSE.md`.
- Ensuite seulement : OCR, signatures, filigranes, carte recto verso.

## Travailler ici

- Modifier `src/`, jamais `dist/` ni `demo/index.html` : lancer `python3 outils/construire.py`.
- Après chaque changement : les essais de `tests/README.md`.

## Licences — à ne jamais enfreindre

- MIT et Apache 2.0 : reprise possible, avec la licence et l'auteur notés dans
  `docs/LICENCES-TIERCES.md`.
- **GPL : lecture seule, aucune ligne copiée.** Reprendre du GPL imposerait sa licence à toute
  l'application.
- Noter la provenance de chaque morceau repris, au moment où on le reprend. Après, on ne sait
  plus.

## Ce qui appartient à ce module

La **prise de vue** (CameraX, caméra du dos imposée) vit ici et sert aussi à
`Appli-qr-code`, qui lui demande l'image et garde son décodage. Ne pas dupliquer la caméra
ailleurs.

L'export PDF sort d'ici ; l'impression appartient à `Appli-imprimantes`. Les deux modules ne
se touchent que par le PDF.

## Règles communes à tous les modules

- **Un seul dépôt de référence.** Toute correction se fait ici, puis est recopiée dans chaque
  application. Jamais de variante propre à une application.
- `VERSION` en semver, historique dans `CHANGELOG.md`, consignes dans ce fichier.
- Chaque application qui intègre le module note la version embarquée (`VERSION_NUMERISATION`).
- La frontière avec l'application hôte — pont Android, manifeste, variables CSS de couleur —
  se garde stable. La casser, c'est une version majeure.
- `demo/` contient une application de démonstration pour essayer le module sans toucher aux
  vraies applications.
- **Demander avant de créer un APK.**

## Ergonomie (vaut pour tout ce qui s'affiche)

- **Tout se déplace par appui long** : icônes, tuiles, éléments de liste, onglets. L'ordre
  choisi est enregistré.
- **Tout tient sur un écran de 320 px de large.** Aucune valeur coupée, pas de texte qui se
  chevauche. Sur petit écran, on retire le superflu plutôt que de tasser. Vérifier à 320 px
  et 390 px avant chaque version.
- Cibles de 44 px au moins. Rien qui dépende du survol. Jamais la couleur seule pour porter
  un sens.
- Se servir des skills d'ergonomie (`design-dashboard-ergonomie`, `impeccable`).
- Interface et documentation en français, tutoiement dans l'interface.

## Compatibilité

Android 7 et plus, donc **WebView Chrome 78** : pas de `??` ni `?.`, pas de `min()`/`max()`/
`clamp()` sans repli déclaré deux fois, pas de `gap` en flex, pas de `inset`, pas de
`:focus-visible`, pas de `:where()`, pas de `dvh`, pas de `overflow:clip`.

## Outil de débogage

Reprendre la dernière version de `utillage-hub/outil-debogage` (`dist/debogage.js`) avant de
publier.
