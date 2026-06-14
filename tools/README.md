# tools/ — Convertisseurs de données (hors runtime)

Ce dossier contiendra les scripts de conversion de données sources vers les packs Foundry.
Ces outils s'exécutent **en dehors de Foundry** (Node.js / Python), jamais à l'intérieur du module runtime.

## Pipeline prévu

```
Source (MD / JSON / CSV)
    └─> normalize.js      Normalise vers un JSON intermédiaire commun
    └─> to-foundry.js     Transforme en documents Foundry (Actor / Item / etc.)
    └─> pack.sh           Appelle foundryvtt-cli pour créer les .ldb
```

## Outils requis

- `foundryvtt-cli` (npm) — création/lecture des packs LevelDB
- Node.js 20+

## Statut

Squelette créé — logique de conversion à implémenter ultérieurement.
