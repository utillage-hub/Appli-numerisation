# Consignes pour Claude — Appli-numerisation

Prise de vue et traitement des documents. L'utilisateur écrit en français ; l'interface et la
documentation restent en français, tutoiement dans l'interface.

Aucune donnée réelle dans ce dépôt : pas de vrai document, pas de vraie facture, pas de
photo personnelle. La démo et les tests n'utilisent que des documents inventés.

## Avant de coder

1. **Mesurer la vitesse sur un Android 7** : détection des bords en JavaScript (opencv.js)
   contre détection native. C'est cet essai qui décide entre le tout-JavaScript et le mixte.
   Tant qu'il n'est pas fait, ne pas écrire la visée.
2. La **première version** est fixée : visée en direct, recadrage, filtres, plusieurs pages,
   PDF. Ne pas commencer par l'OCR, les signatures ou les filigranes.
3. Reprendre ce qui existe dans Mes comptes plutôt que de le réécrire.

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
