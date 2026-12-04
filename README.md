<div align="center">

# CVCible

**Une extension Chrome qui transforme une offre d'emploi en candidature sur mesure, en un clic.**

CV adapté · Lettre de motivation · Message de candidature

![Chrome Extension](https://img.shields.io/badge/Chrome-Manifest_V3-4285F4?logo=googlechrome&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-F7DF1E?logo=javascript&logoColor=black)
![Webpack](https://img.shields.io/badge/Webpack-5-8DD6F9?logo=webpack&logoColor=black)
![Claude API](https://img.shields.io/badge/Claude_API-Sonnet_5.5-D97757?logo=anthropic&logoColor=white)

<br>

<img src="docs/images/hero.png" alt="CV généré par CVCible à partir d'une offre JobTeaser" width="900">

<sub>CV d'une page généré à partir d'une offre JobTeaser. Toutes les données affichées sont fictives.</sub>

</div>

---

## Le problème

Adapter son CV à chaque offre est ce qui fait la différence en recrutement, mais c'est long : relire l'annonce, choisir les expériences à mettre en avant, reformuler, puis tout faire tenir sur une page. Multiplié par des dizaines de candidatures, on finit souvent par envoyer le même CV partout.

**CVCible automatise ce travail.** L'extension lit l'offre ouverte dans le navigateur, la croise avec le profil du candidat et génère en quelques secondes un CV, une lettre ou un message ciblés, prêts à être exportés en PDF.

## Fonctionnalités

- **Détection automatique des offres** sur JobTeaser, LinkedIn et Indeed : titre, entreprise, lieu, type de contrat et description sont extraits dès l'ouverture de l'annonce.
- **Trois types de contenus générés**
  - un **CV adapté** au poste, qui tient sur exactement une page A4 ;
  - une **lettre de motivation** personnalisée ;
  - un **message court** (150 à 250 mots) pour les formulaires ou la messagerie des plateformes.
- **Export PDF** avec mise en page soignée et photo optionnelle, ou copie du texte en un clic.
- **Profil candidat complet** : expériences, projets, formations, compétences et langues. Un champ *commentaire* sur chaque élément permet de guider l'IA (« mettre en avant le leadership », « insister sur les technologies »…).
- **Import d'un CV existant** au format PDF ou TXT, dont le texte est extrait localement et utilisé comme source supplémentaire.

## Comment ça marche

<div align="center">
<img src="docs/images/workflow.png" alt="Panneau latéral : offre détectée, génération en cours, CV prêt" width="820">
</div>

| 1. Détection | 2. Génération | 3. Résultat |
|:---|:---|:---|
| En ouvrant une offre, le panneau latéral affiche les informations extraites de l'annonce. | Un clic sur *CV adapté*, *Lettre* ou *Message* envoie le profil et l'offre à Claude. | L'aperçu s'affiche dans le panneau, prêt à être téléchargé en PDF ou copié. |

### Le profil candidat

Le profil est saisi une seule fois dans la page de configuration et réutilisé pour chaque candidature.

<div align="center">
<img src="docs/images/profile.png" alt="Page de configuration du profil candidat" width="820">
</div>

## Architecture

```mermaid
flowchart LR
    A["Page d'offre<br/>JobTeaser · LinkedIn · Indeed"] -->|content script| B["Scraper<br/>JSON-LD → meta → DOM"]
    B -->|offre structurée| C["Service worker"]
    D["Profil candidat<br/>chrome.storage"] --> C
    C -->|prompt| E["API Claude"]
    E -->|Markdown| F["Panneau latéral"]
    F --> G["Moteur PDF<br/>1 page A4"]
```

L'extension suit l'architecture Manifest V3 : un *content script* par page d'offre, un *service worker* qui orchestre la génération, un *side panel* pour l'interface et une page d'options pour le profil.

### Choix techniques

**Extraction robuste des offres.** Chaque site structure ses pages différemment et les change régulièrement. Le scraper essaie donc plusieurs sources dans l'ordre : les données structurées `JSON-LD` (schéma `JobPosting`), puis les balises `meta`, puis des sélecteurs DOM propres à chaque site, et enfin une extraction générique. Ajouter un nouveau site revient à déclarer un fichier de sélecteurs dans [`src/content/scrapers/`](src/content/scrapers/).

**Un CV qui tient sur une page, ni plus ni moins.** Le prompt demande à Claude de remplir une page A4 sans la dépasser, en ajustant la longueur des puces plutôt qu'en supprimant des expériences. Côté rendu, le [générateur PDF](src/shared/pdf-generator.js) mesure le contenu réel puis l'ajuste en deux phases (réductions CSS progressives, puis zoom) pour garantir une page pleine.

**Une adaptation naturelle.** Les consignes de génération interdisent de recopier les termes de l'offre : le profil est reformulé pour mettre en avant ce qui correspond au poste, sans effet « mots-clés plaqués ». Les commentaires saisis sur chaque expérience sont transmis comme indications au modèle.

**Respect des données personnelles.** Aucun serveur intermédiaire : le profil, la photo et la clé API restent dans le stockage local du navigateur (`chrome.storage`), et l'extension ne communique qu'avec les sites d'offres et l'API Anthropic. Le texte des CV importés est extrait localement avec `pdf.js`.

## Stack technique

| Domaine | Outils |
|:---|:---|
| Extension | Chrome Manifest V3, Side Panel API, `chrome.storage`, content scripts |
| Langage | JavaScript (ES modules), HTML, CSS, sans framework |
| Build | Webpack 5, copy-webpack-plugin |
| IA | API Claude (Anthropic), modèle Sonnet 5.5 |
| Documents | pdf.js (lecture de CV), rendu HTML vers PDF via l'impression du navigateur |

## Installation

**Prérequis :** Node.js 18 ou plus récent, Google Chrome, et une [clé API Anthropic](https://console.anthropic.com/).

```bash
git clone https://github.com/rotsy05/CVCible.git
cd CVCible
npm install
npm run build
```

Puis, dans Chrome :

1. Ouvrir `chrome://extensions` et activer le **mode développeur**.
2. Cliquer sur **Charger l'extension non empaquetée** et sélectionner le dossier `dist/`.
3. Ouvrir les options de CVCible, renseigner son profil, puis sa clé API dans la section **Avancé**.

Pour le développement, `npm run dev` recompile automatiquement à chaque modification.

## Utilisation

1. Ouvrir une offre sur JobTeaser, LinkedIn ou Indeed.
2. Ouvrir le panneau latéral CVCible : l'offre est détectée automatiquement.
3. Choisir *CV adapté*, *Lettre de motivation* ou *Message court*.
4. Télécharger le résultat en PDF (via *Imprimer → Enregistrer en PDF*) ou copier le texte.

## Structure du projet

```
src/
├── background/
│   ├── service-worker.js     # Orchestration : messages, état de l'offre, génération
│   ├── prompt-builder.js     # Construction des prompts (CV, lettre, message)
│   └── claude-api.js         # Appel à l'API Claude et lecture de la réponse
├── content/
│   ├── content-script.js     # Injecté sur les pages d'offres
│   └── scrapers/             # Extraction par site (JobTeaser, LinkedIn, Indeed)
├── sidepanel/                # Interface principale : génération, aperçu, export
├── options/                  # Profil candidat, import de CV, clé API
├── popup/                    # Fenêtre de l'icône de l'extension
└── shared/
    ├── pdf-generator.js      # Mise en page HTML et ajustement sur une page A4
    ├── storage.js            # Accès à chrome.storage
    └── constants.js          # Modèle, limites, clés de stockage
```

## Pistes d'évolution

- Prise en charge d'autres sites d'offres (Welcome to the Jungle, Hellowork…).
- Historique des candidatures générées.
- Choix de plusieurs modèles de mise en page pour le CV.
- Version anglaise des contenus générés.

---

<div align="center">

Conçu et développé par **Rotsy Radaniela**

</div>
