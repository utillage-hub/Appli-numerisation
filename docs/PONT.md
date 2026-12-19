# Contrat avec l'application

Un seul nom : `Numerisation`. Casser ce contrat = version majeure.

```js
const ecran = Numerisation.monter(element, {
  lire: cle => …, ecrire: (cle, texte) => …,       // petits réglages
  fichier: (nom, mime, octets) => message,         // enregistrer ; peut rendre une promesse
  partager: (nom, mime, octets) => …,              // fait apparaître « Partager »
  imprimer: (nom, octetsPdf) => …                  // fait apparaître « Imprimer »
});
ecran.ajouter(fichiers);   // images venues d'ailleurs
ecran.retour();            // bouton Retour d'Android : true si une page était ouverte
ecran.etat();
```
Tout est facultatif. Les pages en cours sont gardées dans la base du navigateur (`numerisation`) :
Android ferme souvent l'appli pendant que l'appareil photo est ouvert.

Côté Android : `<input type="file" capture>` doit ouvrir l'appareil photo. Voir `fr.utillage.socle.Fichiers`
de l'interface commune.

Sans écran : `detecter(image)`, `redresser(image, cadre, { max, ratio })`, `filtrer(image, { filtre, lum, con })`,
`qualite(image)`, `pdf(pages, { format, titre })`. Une image est `{ w, h, d }`, un cadre quatre coins dans le
sens horaire depuis le haut à gauche.

Couleurs lues : `--fg, --muted, --card, --line, --field, --red, --on-red, --bad`.
