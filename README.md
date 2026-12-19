# Appli-numerisation

Prise de vue et traitement des documents : viser, détecter les bords, recadrer, redresser,
filtrer, empiler les pages, lire le texte, sortir un PDF.

Module commun **et** application complète. Mes comptes et la Caisse à Outils viennent y tirer
la fonctionnalité.

## Ce qui marche (0.1.0)

- Photo ou images du téléphone, plusieurs à la suite. Sens de la photo corrigé, même sur un vieil Android.
- Bords repérés, coins et côtés à déplacer au doigt avec une loupe, pivoter.
- Page redressée à ses vraies proportions. Une feuille A4 sort en A4.
- Cinq rendus : original, couleur nette, éclairci, gris, noir et blanc. Ombres retirées. Luminosité et contraste.
- Plusieurs pages : déplacer par appui long, retirer, refaire, dupliquer, même aspect partout.
- PDF (A4 ou taille du document, trois qualités) et images.
- Avertit d'une photo sombre ou floue. Le document en cours est gardé si l'appli se ferme.

**Pas encore : la visée en direct.** Elle attend la mesure de vitesse (`docs/VITESSE.md`).

## La prise de vue vit ici

C'est la décision structurante du 30/11. La visée en direct (**CameraX**) est réclamée par
trois chantiers à la fois : la lecture du QR code en direct, la visée du scanner de documents,
et l'ouverture systématique de la **caméra du dos**. Elle se construit donc **une seule fois,
ici**, et `Appli-qr-code` vient lui demander l'image ou le flux — ce module garde le décodage.

Pourquoi la caméra du dos n'est pas acquise : la page demande déjà `capture="environment"`,
mais l'application passe la main à l'Appareil photo du téléphone
(`ACTION_IMAGE_CAPTURE`), qui s'ouvre sur la dernière caméra utilisée — parfois celle de
l'écran. Une visée intégrée règle le problème pour de bon.

## Séparé de `Appli-imprimantes`, et c'est voulu

Le module imprimantes parle à du matériel — USB, Bluetooth, réseau, ESC/POS, PCL6. Ici c'est
de la caméra et du traitement d'image. Rien en commun dans le code. Les deux se rejoignent
sur **un seul objet : le PDF** — celui-ci le produit, l'autre le consomme. Enchaîner les deux
fait une photocopieuse : ça vaut un bouton, pas un dépôt commun.

## Les deux façons de le construire — à trancher au démarrage

1. **Tout en JavaScript** (jscanify + opencv.js, ~9 Mo, en plus de notre éditeur) : une seule
   version pour le téléphone, l'artefact et l'ordinateur. La visée passe par la caméra de la
   WebView : **rapidité à mesurer sur un Android 7**.
2. **Mixte** : visée et détection en direct **natives** (CameraX + le C++ d'OSS-DocumentScanner),
   plus rapides et plus fiables sur un vieux téléphone ; recadrage, filtres, pages et PDF
   restent en JavaScript, donc communs à tous. Plus long à monter (OpenCV natif, C++).

**Faire l'essai de vitesse avant de choisir.** C'est la première tâche du module.

## Les licences, règle absolue

- **MIT et Apache 2.0** : le code peut être repris, en gardant le fichier de licence et la
  mention de l'auteur dans `docs/LICENCES-TIERCES.md`.
- **GPL** : on regarde comment c'est fait, **on ne copie pas une ligne**. Sinon toute
  l'application devrait passer en GPL.

### À reprendre
| Projet | Licence | Ce qu'on y prend |
|---|---|---|
| `ossappscollective/OSS-DocumentScanner` | MIT | Le cœur C++ OpenCV : détection des bords et du pli central d'un livre, `WhitePaperTransform` (papier blanchi, ombres supprimées), simplification des couleurs, OCR |
| `puffinsoft/jscanify` | MIT | Détection et redressement **en JavaScript** (opencv.js) |
| `journeyapps/zxing-android-embedded` | Apache 2.0 | Lecture de QR en direct, caméra du dos |
| CameraX (Jetpack) | Apache 2.0 | Visée intégrée, caméra du dos imposée |
| `mayuce/AndroidDocumentScanner` | MIT | Écran de recadrage par les coins, avec loupe |
| `mzucker/page_dewarp` | MIT | Aplanir la courbure d'un livre (plus tard) |

### À lire seulement
`egdels/makeacopy` (Apache 2.0 mais Android 10+), `pynicolas/FairScan` (GPL-3, bon modèle
d'ergonomie), `allgood/OpenNoteScanner` (GPL-3).

## Ce qui existe déjà dans Mes comptes

À reprendre et à sortir de `source/features.js` (« Éditeur photo », vers les lignes 375 à 610) :
détection des bords (`detectQuad`), recadrage par les coins, redressement (`warp`),
luminosité, contraste, noir et blanc. Plus la lecture du texte par **ML Kit Text Recognition**
(modèle embarqué, hors ligne) et le PDF par jsPDF.

## Rien ne sort du téléphone

On s'inspire du fonctionnement de CamScanner, pas de son modèle : **aucun compte, aucun
service en ligne, aucune image envoyée nulle part.** C'est un argument de l'application, à
afficher.

## Organisation du dépôt

```
src/      traitement d'image, PDF, écran (assemblés par outils/construire.py)
dist/     numerisation.js : ce que les applications recopient
demo/     page d'essai
docs/     PONT.md, VITESSE.md, LICENCES-TIERCES.md
tests/    voir tests/README.md
java/     réservé à la visée native, si la mesure l'impose
```
