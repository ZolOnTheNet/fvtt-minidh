# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Vue d'ensemble

**miniDH** est un **module** FoundryVTT posé *par-dessus* le système Foundryborne (id `daggerheart`, v2.2.6+, Foundry v14). Ce n'est pas un fork ni un système indépendant : une surcouche par flags + injection de feuille + hooks.

Objectif : ajouter le « delta » miniDH (traits configurables, LOAD, magie à perte) sans ré-implémenter le moteur DH (dés de dualité, HP, seuils, Espoir/Peur, Maîtrise).

## Structure du module

```
module.json              Manifest (dépendances : daggerheart, lib-wrapper)
scripts/
  minidh.js              Point d'entrée — hooks init/ready/renderActorSheet
  settings.js            Réglages monde : traitSet (A/B), traitMapping, conFallback, xpTierTable
  traits.js              Relabelling de CONFIG.DH.ACTOR.abilities via i18n
  flags.js               Namespace fvtt-minidh.* et helpers get/set/unset
  sheet-inject.js        Injection défensive des sections LOAD et Magie dans la feuille
lang/
  fr.json                i18n français (source primaire)
  en.json                i18n anglais
templates/partials/
  load-section.hbs       Section équipement LOAD (inventaire à slots)
  magic-section.hbs      Section magie à perte de sort
styles/minidh.css        Styles des sections injectées
tools/                   Convertisseurs de données hors-runtime (stubs)
```

## Décisions d'architecture figées

| Sujet | Décision |
|---|---|
| PV | Modèle DH inchangé (HP discrets + seuils Majeur/Sévère) |
| Traits | 6 slots, modificateurs plats, départ max +2 |
| Jeu de traits | Option A (DH) ou B (D&D/SD) — réglage monde, relabel par i18n |
| Progression | Paliers T1-T4, XP/10, table xpTierTable en config (pas en dur) |
| Améliorations | Free-pick DH, 2/niveau, slots limitant la répétition |
| LOAD | Inventaire à slots, équipement découvert en jeu, stocké en flags. Dés consommables d20→d12→d10→d8→d6→d4→épuisé, descente d'un cran sur un seuil configurable (setting monde, défaut 1-2) |
| Magie | Système hybride PM + perte de sort (brouillon complet retenu). Jauge PM séparée du Stress, overflow vers Stress à 0 PM. Échec Peur = sort perdu jusqu'au repos long ; Échec Espoir = rien. Dé Espoir = 1 = fumble quel que soit le résultat global → table de contre-coup d100. Récupération : repos court (1d4+Palier réparti sorts/PM/Stress), repos long (tout), récupération active en jeu (dépense PM + jet vs Difficulté du sort). Détail complet : `F:\MesDocs\JDR\DaggerHeart\extensions\Projet_miniDH\DocsProjets\miniDH_magie_regles_draft.md`. Hook sur jet de dualité. |

## Système Foundryborne — points d'injection

- **Traits** : `system.traits.{slot}.value` (Number) + `.tierMarked` (Boolean)
  - Slots : `agility`, `strength`, `finesse`, `instinct`, `presence`, `knowledge`
  - Labels lus depuis `CONFIG.DH.ACTOR.abilities[slot].label` (clé i18n)
  - Conteneur HTML : `.character-traits`, chaque trait a `data-attribute="{slot}"`
- **Rendu feuille** : `Hooks.on('renderActorSheet', ...)` — ré-injecté à chaque rendu
- **Relabelling** : modifier `CONFIG.DH.ACTOR.abilities[slot].label` dans le hook `ready` (option B uniquement)

## Namespace flags `fvtt-minidh.*`

Voir `scripts/flags.js` pour les clés complètes. Grandes familles :
- `load.*` — slots LOAD et capacité
- `magic.*` — sorts disponibles / épuisés
- `progression.*` — XP, niveau, palier
- `improvements` — améliorations prises

## Règles de développement

- **Ne jamais ré-implémenter** : dualité, HP/seuils, Espoir/Peur, Maîtrise — c'est Foundryborne qui gère.
- **UTF-8 partout** — historique de problèmes Windows-1252 sur ce poste.
- **UI et commentaires en français.**
- Vérifier les sélecteurs CSS de la feuille DH dans `build/daggerheart.js` avant tout nouveau point d'injection.
- Les scripts `tools/` ne s'exécutent pas dans Foundry — garder le dossier propre du runtime.

## Document de règles de référence

Les règles miniDH sont documentées dans un projet séparé :
`F:\MesDocs\JDR\DaggerHeart\extensions\Projet_miniDH`

Consulter ce projet pour toute question sur les mécaniques de jeu avant de coder une feature.
