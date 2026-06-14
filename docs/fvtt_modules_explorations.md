# Exploration des modules Daggerheart — FoundryVTT v14

> Rédigé le 2026-06-14 | Système : `daggerheart` v2.3.4 | Foundry v14.364

---

## Contexte général

Le système `daggerheart` (Foundryborne) expose son API via `game.system.api` (disponible au hook `init`).
Socket activé. Types d'acteurs : `adversary`, `character`, `companion`, `environment`, `npc`, `party`.
Types d'items : `ancestry`, `community`, `class`, `subclass`, `feature`, `domainCard`, `consumable`, `loot`, `weapon`, `armor`, `beastform`, `attachableItem`.

---

## 1. `art-for-daggerheart` — v1.1.4

### Fonction déclarée
Appliquer de l'art (portraits + tokens) aux adversaires via le mécanisme `compendiumArtMappings` de Foundry.
Deux mappings : `daggerheart` → `adversaries-mapping.json`, `daggerheart-unofficial` → `daggerheart-uo-adversaries.json`.

### Fonctions non-documentées mais présentes

| Fonctionnalité | Détail |
|---|---|
| Token Auto Rotate | Synchronise la rotation automatique du token avec le core Foundry (`tokenAutoRotate`) |
| Token Ring Color | Couleur personnalisable de l'anneau de token (`ringColor`, sélecteur couleur, défaut `#8f0000`) |
| Token Mode | 5 styles de token : `wildcards`, `wildcardsRings`, `circle`, `circleRings`, `portraitRings` |
| Token Scaling | Largeur (`tokenWidth`) et hauteur (`tokenHeight`) du token (Number, défaut 1.0) |
| Image Fit Mode | Mode d'ajustement de l'image : `fill`, `contain`, `cover`, `width`, `height` (défaut `contain`) |
| Debug Logging | Logs de débogage activables (`debugLogging`) |
| Pack de macros | Pack `art-for-dh-macros` inclus dans le module |

### Hook utilisé
`applyCompendiumArt` — intercepte et transforme l'application d'art de compendium.

### Assets inclus
`adversaries/circle/`, `adversaries/portraits/`, `adversaries/tokens/`, `token-frames/`, `turn-marker/`.

### Résumé
Art-for-DH fait bien plus que mettre des icônes : il pilote **le rendu visuel complet des tokens** (style, couleur d'anneau, scaling, fit). À considérer comme la couche graphique des adversaires.

---

## 2. `daggerheart-advmanager` — v0.3.1

### API globale `window.AM`

| Méthode | Rôle |
|---|---|
| `AM.Manage()` | Gestionnaire principal d'adversaires (GM seulement) |
| `AM.LiveManager()` | Fenêtre temps-réel (token sélectionné → stats live) |
| `AM.CompendiumManager()` | Gestion des compendiums sources |
| `AM.CompendiumStats()` | Statistiques sur les compendiums (GM) |
| `AM.DiceProbability()` | Calculateur de probabilités de dés |
| `AM.EncounterBuilder()` | Constructeur de rencontres (GM) |
| `AM.ImportFeatures()` | Import de features depuis des compendiums d'acteurs |
| `AM.UpdateFeatures()` | Mise à jour des features (GM) |

### Capacité d'import — `importer.js`

**Ce que fait `ImportFeatures` :**
- Lit un compendium **Actor** (pas Item) et extrait les items embarqués dans chaque adversaire.
- Crée une **hiérarchie 3 niveaux** dans le répertoire Items : `Root / Type d'adversaire / Catégorie` (Action, Reaction, Passive).
- Déduplique par `nom + type + tier + dossier` (liste `ALWAYS_DUPLICATE` pour les exceptions hardcodées).
- Ajoute des flags `importedFrom.*` (compendium, adversary, tier, type, customTag, originalId).

**Ce que fait `Manage()` :**
- Gère les adversaires **existants dans le monde** (variation de tier, type, stats).
- Ne crée pas de nouveaux acteurs depuis du texte brut.
- Applique les templates de son pack `templates` (acteurs pré-configurés).

**Résumé import :**
AdvManager importe des **features (items)** extraites d'adversaires de compendium. Il ne crée pas d'acteurs depuis du texte. Il peut varier les stats d'adversaires existants. Pas d'import en lot de statblocks texte.

### Packs inclus

| Pack | Type |
|---|---|
| `custom-features` | Item |
| `all-features` | Item |
| `macros` | Macro |
| `templates` | Actor (templates d'adversaires) |

### Hooks
- `renderDaggerheartMenu` → ajoute des boutons au menu système DH.
- `renderActorDirectory` → bouton "Manage Adversaries".
- `controlToken` → mise à jour du Live Manager.

### Settings notables
- `extraCompendiums` — compendiums Actor supplémentaires à scanner.
- `featureCompendiums` — compendiums de features.
- `importFolderName` — nom du dossier d'import.
- `autoAddFeatures` — ajout auto de features au tier-up.

---

## 3. `dh-statblock-importer` — v0.3.1 ("Stats Toolbox")

### API globale `window.SI`

| Méthode | Rôle |
|---|---|
| `SI.Open()` | Ouvre la fenêtre d'import de statblocks |
| `SI.CreateStatblock()` | Ouvre l'exporteur de statblock |

### Modes d'import (8 modes)

| Mode | Type créé | Batch ? |
|---|---|---|
| `adversary` | Actor (adversary) | Oui — détection par `Tier X` ou séparateur `===` |
| `environment` | Actor (environment) | Oui — idem |
| `loot` | Item (loot) | Oui — double saut de ligne ou `===` |
| `consumable` | Item (consumable) | Oui — idem |
| `weapon` | Item (weapon) | Oui — idem |
| `armor` | Item (armor) | Oui — idem |
| `feature` | Item (feature) | Oui — idem |
| `domainCard` | Item (domainCard) | Oui — idem |

**L'import en lot est natif et complet.**

### Fonctionnalités avancées

**+Features** (opt-in) :
Lors d'un import d'adversaire/environment, crée aussi des copies des features en tant qu'Items dans une hiérarchie dédiée : `📦 Imported Items / ✨ Adversary Features / {Type} / {FeatureType}`.

**+Code Generator** (opt-in, modes weapon/armor) :
Extrait le texte de feature d'une arme/armure et ouvre un dialogue de génération de code pour créer un compendium.

**Actions auto-détectées dans les descriptions :**
- `Mark Stress / Mark X Stress`
- `Spend Fear / Spend X Fear`
- `Spend Hope / Spend X Hope`
- Réaction de trait (`Strength Reaction Roll`, etc.)
- `Make an attack / Make a standard attack`
- Formules de dés de dommage (`XdY`, `XdY+Z`) avec type (physical/magical/direct)

**Hiérarchie de dossiers acteurs :** `Root / Type / Tier X` (couleurs par type, hardcodées).

**Validation préalable :** bouton "Validate" qui parse sans créer, affiche un aperçu avec statut par champ.

**Sélection d'image :** clic sur le portrait dans la preview → FilePicker.

### Packs inclus

| Pack | Type |
|---|---|
| `all-features` | Item |
| `macros` | Macro |
| `journal` | JournalEntry (instructions par mode) |

### Résumé
dh-statblock-importer est **l'outil d'import depuis texte le plus complet**. Import en lot natif pour tous les types. Validation, preview, +Features, +Code. Pas besoin de sur-programme pour le batch — c'est déjà là.

---

## 4. `minidh` — v0.1.0

Voir `CLAUDE.md` à la racine pour l'architecture détaillée.

### État actuel
- Traits configurables (set A DH / set B D&D) via i18n relabeling.
- Sections LOAD et Magie injectées dans la feuille character.
- Dépendances : `daggerheart` v2.0.0+, `lib-wrapper` v1.12.0+.
- 4 settings monde : `traitSet`, `traitMapping`, `conFallback`, `xpTierTable`.
- Flags namespace `minidh.*` : `load.*`, `magic.*`, `progression.*`, `improvements`.

### Fonctionnalités prévues / manquantes
Voir `fvtt_minidh_planv001.md`.

---

## Synthèse des interactions entre modules

```
art-for-daggerheart     → rendu visuel tokens/portraits
daggerheart-advmanager  → gestion/variation d'adversaires + import de features depuis compendiums
dh-statblock-importer   → import depuis texte brut (batch, tous types)
minidh                  → surcouche règles (traits, LOAD, magie) + compendiums protégés
```

**Risques de conflit :**
- `daggerheart-advmanager` et `dh-statblock-importer` créent tous deux des dossiers `importedFrom` avec des structures similaires → pas de conflit fonctionnel mais doublon possible si les deux sont utilisés.
- Les deux utilisent `renderDaggerheartMenu` et `renderActorDirectory` → coexistence normale, les boutons s'accumulent.
- `minidh` touche `renderActorSheet` → vérifier que les sélecteurs CSS résistent aux mises à jour DH.
