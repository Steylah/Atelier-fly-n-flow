# L'Atelier Flow et Fly

Outil pour composer rapidement des séquences de yoga et de yoga aérien, avec une fiche par posture (anatomie, dimension spirituelle, illustration).
Studio **Flow et Fly** · *Inspiration en altitude* · https://www.flyetflowbysteylah.yoga/

## Contenu du dépôt

| Dossier / fichier | Rôle |
|---|---|
| `head.html`, `body.html` | Mise en page et styles de l'application |
| `poses.js`, `poses2.js` | Les postures (textes, familles, niveaux, illustrations) |
| `figure.js` | Schémas musculaires des postures |
| `app.js` | Fonctionnement de l'application (séquences, fiches, export) |
| `illustrations/` | Illustrations des postures (JPEG) |
| `sources/` | Textes d'origine : cartes de yoga aérien, descriptifs 47-76, postures à ajouter |
| `web/build-web.py` | Fabrique la version « site web » pour les élèves |
| `web/site/` | Version « site web » prête à mettre en ligne |

## Fabriquer l'application

```bash
bash build.sh               # crée atelier-fly-and-flow.html (version complète, un seul fichier)
python3 web/build-web.py    # met à jour web/site/ (version élèves)
```

Les grandes illustrations originales en PNG (≈5 Mo chacune) ne sont pas dans ce dépôt : seules les versions allégées y sont.
