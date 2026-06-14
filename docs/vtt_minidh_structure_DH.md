# Structures de données Daggerheart (Foundryborne) — Référence miniDH

> Système `daggerheart` v2.3.4 | Foundry v14.364 | Relevé le 2026-06-14
> Source : `build/daggerheart.js`, `dh-statblock-importer/scripts/templates.js` + `app.js`

---

## Table des matières

1. [Types d'acteurs](#1-types-dacteurs)
2. [Types d'items](#2-types-ditems)
3. [Structures partagées](#3-structures-partagées)
4. [Valeurs enum du système](#4-valeurs-enum-du-système)
5. [Format d'import dh-statblock-importer](#5-format-dimport-dh-statblock-importer)
6. [Templates complets (dh-statblock-importer)](#6-templates-complets-dh-statblock-importer)

---

## 1. Types d'acteurs

Le système déclare 6 types d'acteurs. ID système : `daggerheart`.

### 1.1 `adversary` — DhAdversary

Accès API : `game.system.api.models.actors.DhAdversary`

```
system:
  tier              NumberField (int, required) — choices: CONFIG.DH.GENERAL.tiers
  type              StringField (required, initial: 'standard') — choices: voir §4.1
  motivesAndTactics StringField
  notes             HTMLField
  difficulty        NumberField (int, required, initial: 1)
  hordeHp           NumberField (int, required, initial: 1)
  criticalThreshold NumberField (int, min:1, max:20, initial: 20)

  damageThresholds:
    major           NumberField (int, required, initial: 0)
    severe          NumberField (int, required, initial: 0)

  resources:
    hitPoints:
      value         NumberField (int, min:0, initial: 0)
      max           NumberField (nullable)
    stress:
      value         NumberField (int, min:0, initial: 0)
      max           NumberField (nullable)

  attack:           ActionField (voir §3.1 — structure complète)
    name            StringField (initial: 'Attack')
    range           StringField — choices: voir §4.3
    roll:
      type          'attack'
      trait         null (adversaires n'ont pas de trait par défaut)
      bonus         StringField/null — ex: '+2', '-1'
      advState      'neutral'
    damage:
      parts:
        hitPoints:  DHDamageData (voir §3.2)
      includeBase   false
      direct        false

  experiences:      TypedObjectField
    [id]:
      name          StringField
      value         NumberField (int, initial: 1)
      description   StringField

  bonuses:
    roll:
      attack:       { bonus: 0, dice: [] }
      action:       { bonus: 0, dice: [] }
      reaction:     { bonus: 0, dice: [] }
    damage:
      physical:     { bonus: 0, dice: [] }
      magical:      { bonus: 0, dice: [] }

  resistance:
    physical:       { resistance: false, immunity: false, reduction: 0 }
    magical:        { resistance: false, immunity: false, reduction: 0 }

  size              StringField (initial: 'medium')
  advantageSources  ArrayField(StringField)
  disadvantageSources ArrayField(StringField)

  rules:
    conditionImmunities:
      hidden, restrained, vulnerable  BooleanField
    damageReduction:
      thresholdImmunities:
        minor       BooleanField
      reduceSeverity:
        magical, physical  NumberField
    attack.damage:
      hpDamageMultiplier        NumberField (initial: 1)
      hpDamageTakenMultiplier   NumberField (initial: 1)

prototypeToken:
  bar1: { attribute: 'resources.hitPoints' }
  bar2: { attribute: 'resources.stress' }
  disposition: -1
items: []   ← embedded items (features)
```

### 1.2 `environment` — DhEnvironment

```
system:
  tier              NumberField (int, required) — choices: CONFIG.DH.GENERAL.tiers
  type              StringField — choices: voir §4.2
  impulses          StringField
  difficulty        NumberField (int, required, initial: 11)
  notes             HTMLField
  description       HTMLField

  potentialAdversaries: TypedObjectField
    [id]:
      label         StringField
      adversaries   ForeignDocumentUUIDArrayField (type: Actor)

items: []
```

### 1.3 `character` — DhCharacter

```
system:
  traits:
    agility:    { value: NumberField(int), tierMarked: BooleanField }
    strength:   { value: NumberField(int), tierMarked: BooleanField }
    finesse:    { value: NumberField(int), tierMarked: BooleanField }
    instinct:   { value: NumberField(int), tierMarked: BooleanField }
    presence:   { value: NumberField(int), tierMarked: BooleanField }
    knowledge:  { value: NumberField(int), tierMarked: BooleanField }

  proficiency   NumberField (int, initial: 1)
  evasion       NumberField (int, initial: 0)

  damageThresholds:
    major, severe  NumberField (int, initial: 0)

  resources:
    hitPoints:  { value, max }
    stress:     { value, max }

  experiences:  TypedObjectField
    [id]: { name, value, description, core: BooleanField }

  gold:         GoldField (coins, handfuls, bags, chests)
  scars:        NumberField (int, initial: 0)

  biography:
    background  HTMLField
    connections HTMLField
    characteristics:
      pronouns, age, faith  StringField

  attack:       ActionField
  levelData:    EmbeddedDataField (DhLevelData — classe, sous-classe, etc.)

  bonuses:
    roll: attack, spellcast, trait, action, reaction, primaryWeapon, secondaryWeapon
    damage: physical, magical, primaryWeapon, secondaryWeapon
    healing: { bonus, dice }
    range: { weapon, spell, other }
    rally: ArrayField(StringField)
    rest: { shortRest, longRest }
    maxLoadout: NumberField (int)

  companion:    ForeignDocumentUUIDField (type: Actor, nullable)
  rules:        SchemaField (immunités, réductions, dualité, etc.)
```

### 1.4 `companion` — DhCompanion

```
system:
  resources: { hitPoints, stress }
  attack: ActionField
  rules: SchemaField
```

### 1.5 `npc` — DhNPC

```
system:
  motives       StringField
  (structure simplifiée — pas de traits ni ressources complexes)
```

### 1.6 `party` — DhParty

```
system:
  members       ForeignDocumentUUIDArrayField
  inventory     (items partagés quantifiables)
```

---

## 2. Types d'items

13 types d'items déclarés.

### 2.1 `feature` — DHFeature

```
system:
  featureForm       StringField (required, initial: 'passive')
                    choices: voir §4.5
  originItemType    StringField (choices: CONFIG.DH.ITEM.featureTypes, nullable)
  multiclassOrigin  BooleanField (initial: false)
  identifier        StringField
  description       HTMLField
  resource          SchemaField (nullable)
  actions           ActionsField (voir §3.3)
  attribution       {}
```

### 2.2 `weapon` — DHWeapon

```
system:
  tier              NumberField (int, required, min:1, initial: 1)
  equipped          BooleanField (initial: false)
  secondary         BooleanField (initial: false)
  burden            StringField (required, initial: 'oneHanded')
                    choices: 'oneHanded' | 'twoHanded'
  description       HTMLField
  quantity          NumberField (int, initial: 1)
  attribution       {}
  actions           ActionsField
  attached          ArrayField(DocumentUUIDField)
  weaponFeatures    ArrayField of { value, effectIds[], actionIds[] }

  attack:           ActionField (voir §3.1)
    name            'Attack'
    range           StringField — choices: voir §4.3
    roll:
      trait         StringField — choices: §4.4 (ex: 'agility')
      type          'attack'
      bonus         null
      advState      'neutral'
    damage:
      parts:
        hitPoints:  DHDamageData
          type: ['physical']
          value: { multiplier:'prof', dice:'d8', flatMultiplier:1, bonus:null }

  rules:
    attack.roll.trait  StringField (nullable, override du trait)
```

### 2.3 `armor` — DHArmor

```
system:
  tier              NumberField (int, required, min:1, initial: 1)
  equipped          BooleanField (initial: false)
  description       HTMLField
  quantity          NumberField (int)
  attribution       {}
  actions           ActionsField
  attached          ArrayField
  armorFeatures     ArrayField of { value, effectIds[], actionIds[] }

  armor:
    current         NumberField (int, min:0, initial: 0)
    max             NumberField (int, required, initial: 0)  ← score d'armure de base

  baseThresholds:
    major           NumberField (int, initial: 0)
    severe          NumberField (int, initial: 0)
```

### 2.4 `domainCard` — DHDomainCard

```
system:
  domain            StringField (required, initial: 'arcana')
                    choices: voir §4.6
  level             NumberField (int, initial: 1)
  recallCost        NumberField (int, initial: 0)
  type              StringField (required, initial: 'ability')
                    choices: 'ability' | 'spell' | 'grimoire'
  inVault           BooleanField (initial: false)
  vaultActive       BooleanField (required, initial: false)
  loadoutIgnore     BooleanField (required, initial: false)
  domainTouched     NumberField (nullable, initial: null)
  description       HTMLField
  resource          SchemaField
  actions           ActionsField
  attribution       {}
```

### 2.5 `consumable` — DHConsumable

```
system:
  consumeOnUse      BooleanField (initial: true)
  description       HTMLField
  quantity          NumberField (int, initial: 1)
  actions           ActionsField   ← toujours inclure "Spend Use"
  attribution       {}
```

### 2.6 `loot` — DHLoot

```
system:
  description       HTMLField
  quantity          NumberField (int, initial: 1)
  actions           ActionsField
  attribution       {}
```

### 2.7 `ancestry` — DHAncestry

```
system:
  description       HTMLField
  features          embedded items
```

### 2.8 `community` — DHCommunity

```
system:
  description       HTMLField
  features          embedded items
```

### 2.9 `class` — DHClass

```
system:
  description       HTMLField
  features          embedded items
  subclasses        embedded items
```

### 2.10 `subclass` — DHSubclass

```
system:
  description       HTMLField
  features          embedded items
```

### 2.11 `beastform` — DHBeastform

```
system:
  attack:           ActionField
  evasion           NumberField
  description       HTMLField
```

### 2.12 `attachableItem` — DHAttachableItem

```
system:
  description       HTMLField
  attached          ArrayField(DocumentUUIDField)
```

---

## 3. Structures partagées

### 3.1 ActionField — structure d'une action / attaque

```javascript
{
  _id:          randomID(),       // généré
  name:         String,
  img:          String (URL),
  systemPath:   'attack' | 'actions',
  baseAction:   Boolean,
  chatDisplay:  Boolean,
  type:         'attack' | 'damage' | 'effect',
  actionType:   'action' | 'reaction' | 'free',
  range:        String — voir §4.3,
  target:       { type: 'any'|'self'|'area', amount: Number|null },
  roll: {
    type:         'attack' | null,
    trait:        String|null — voir §4.4,
    difficulty:   Number|null,
    bonus:        String|null — ex: '+2',
    advState:     'neutral' | 'advantage' | 'disadvantage',
    diceRolling: {
      multiplier:     'prof' | 'flat' | 'tier' | 'cast' | 'scale' | 'result',
      flatMultiplier: Number (initial: 1),
      dice:           'd4'|'d6'|'d8'|'d10'|'d12'|'d20',
      compare:        null,
      treshold:       null
    },
    useDefault: Boolean
  },
  damage: {
    parts: {
      hitPoints: DHDamageData  // voir §3.2
    },
    includeBase: Boolean,
    direct:      Boolean
  },
  areas:        [],
  cost:         [],          // voir §3.4
  uses: {
    value:            Number|null,
    max:              Number|String|null,
    recovery:         null,
    consumeOnSuccess: Boolean
  },
  effects:      [],
  triggers:     [],
  save: {
    trait:      String|null,
    difficulty: Number|null,
    damageMod:  'none' | String
  },
  description:  String,
  originItem:   { type: 'itemCollection' | String }
}
```

### 3.2 DHDamageData — partie de dégâts

```javascript
{
  type:         Array<'physical'|'magical'>,  // SetField
  applyTo:      'hitPoints' | 'stress',
  resultBased:  Boolean (initial: false),
  base:         Boolean (readonly, initial: false),

  value: {      // DHActionDiceData — dégâts principaux
    multiplier:     'prof'|'flat'|'tier'|'cast'|'scale'|'result',
    flatMultiplier: Number (initial: 1),
    dice:           'd4'|'d6'|'d8'|'d10'|'d12'|'d20',
    bonus:          Number|null,
    custom: {
      enabled: Boolean,
      formula: String    // formule libre si enabled=true
    }
  },

  valueAlt: {   // DHActionDiceData — dégâts alternatifs (ex: horde)
    multiplier:     'flat',
    flatMultiplier: Number (initial: 1),
    dice:           'd6',
    bonus:          Number|null,
    custom:         { enabled: false, formula: '' }
  }
}
```

### 3.3 ActionsField — dictionnaire d'actions annexes

```javascript
actions: {
  [randomID()]: ActionField   // une ou plusieurs actions
}
```

Actions auto-créées par dh-statblock-importer (détection dans description) :
- `Mark Stress` / `Mark X Stress` → type: 'effect', cost: [{key:'stress', value:N}]
- `Spend Fear` / `Spend X Fear` → type: 'effect', cost: [{key:'fear', value:N}]
- `Spend Hope` / `Spend X Hope` → type: 'effect', cost: [{key:'hope', value:N}]
- `TRAIT Reaction Roll` → type: 'attack', save.trait: 'strength'|'agility'|etc.
- `Make an attack` → type: 'attack'
- Formule dés + "damage" → type: 'damage', damage.parts.hitPoints (custom formula)

### 3.4 Cost — coût d'une action

```javascript
cost: [{
  scalable:         Boolean (initial: false),
  key:              'stress' | 'fear' | 'hope' | 'quantity' | String,
  value:            Number,
  itemId:           null,
  step:             null,
  consumeOnSuccess: Boolean
}]
```

---

## 4. Valeurs enum du système

### 4.1 Types d'adversaires (`CONFIG.DH.ACTOR.allAdversaryTypes`)

| Valeur interne | Affichage |
|---|---|
| `bruiser` | Bruiser |
| `horde` | Horde |
| `leader` | Leader |
| `minion` | Minion |
| `ranged` | Ranged |
| `skulk` | Skulk |
| `social` | Social |
| `solo` | Solo |
| `standard` | Standard |
| `support` | Support |

Cas spécial : `Horde (X/HP)` — déclenche `type:'horde'` + `hordeHp: X`.

### 4.2 Types d'environnements (`CONFIG.DH.ACTOR.environmentTypes`)

| Valeur | Affichage |
|---|---|
| `exploration` | Exploration |
| `social` | Social |
| `traversal` | Traversal |
| `event` | Event |

### 4.3 Portées d'attaque / arme

| Valeur interne | Texte d'import |
|---|---|
| `melee` | Melee |
| `veryClose` | Very Close |
| `close` | Close |
| `far` | Far |
| `veryFar` | Very Far |

### 4.4 Traits de personnage (`CONFIG.DH.ACTOR.abilities`)

| Valeur interne | Label DH | Label D&D/SD (set B miniDH) |
|---|---|---|
| `agility` | Agility | DEX |
| `strength` | Strength | STR |
| `finesse` | Finesse | DEX* |
| `instinct` | Instinct | WIS |
| `presence` | Presence | CHA |
| `knowledge` | Knowledge | INT |

*recouvrement finesse/agility → DEX intentionnel en set B.

### 4.5 Formes de features (`CONFIG.DH.ITEM.featureForm`)

| Valeur interne | Texte d'import |
|---|---|
| `passive` | Passive (ou absent) |
| `action` | Action |
| `reaction` | Reaction |

### 4.6 Domaines (`CONFIG.DH.DOMAIN.domains`)

| Valeur interne | Affichage |
|---|---|
| `arcana` | Arcana |
| `blade` | Blade |
| `bone` | Bone |
| `codex` | Codex |
| `grace` | Grace |
| `midnight` | Midnight |
| `sage` | Sage |
| `splendor` | Splendor |
| `valor` | Valor |

Types de cartes de domaine : `ability` | `spell` | `grimoire`

### 4.7 Types de dégâts

`physical` | `magical`

### 4.8 Types de dés

`d4` | `d6` | `d8` | `d10` | `d12` | `d20`

### 4.9 Multiplicateurs (DHActionDiceData)

`prof` | `cast` | `scale` | `result` | `flat` | `tier`

### 4.10 Tiers

`1` | `2` | `3` | `4`

---

## 5. Format d'import dh-statblock-importer

Module `dh-statblock-importer` v0.3.1. Ouvrir via `SI.Open()` ou bouton dans l'Actor Directory.

### Séparateurs batch

- **Défaut (`blankLine`)** : double saut de ligne entre blocs (items) ; ligne `Tier X` en début de bloc pour acteurs.
- **Alternatif (`separator`)** : ligne `===` entre chaque bloc (tous types).

Le mode se change dans les settings du module (`separatorMode`).

---

### Mode `adversary`

**Détection batch** : chaque bloc commence par un nom puis `Tier X TYPE` sur la ligne suivante.

```
[Nom de l'adversaire]
Tier [1-4] [Type]
[Description optionnelle sur une ou plusieurs lignes]
[Motives & Tactics: texte sur une ou plusieurs lignes]
[Stat line(s) — segments séparés par | ou une ligne par stat]
[FEATURES:]
[Nom feature] - [Passive|Action|Reaction][: description en ligne]
[suite de la description feature si pas de colon]
```

**Lignes de stats** (peuvent être sur une même ligne séparées par `|`, ou sur plusieurs lignes) :

| Segment | Format | Exemple |
|---|---|---|
| HP | `HP: N` | `HP: 60` |
| Stress | `Stress: N` | `Stress: 6` |
| Thresholds | `Thresholds: N / N` | `Thresholds: 12 / 25` |
| Difficulty | `Difficulty: N` | `Difficulty: 15` |
| ATK bonus | `ATK: +N` ou `ATK: -N` | `ATK: +4` |
| Nom attaque + portée | `Nom: Portée` | `Slash: Melee` |
| Dégâts dés | `NdN[+/-N] phy[/mag]` | `2d8+3 phy` ou `1d6 phy/mag` |
| Dégâts statiques | `N phy` | `8 phy` |
| Experiences | `Experience: Nom +N, Nom2 -N` | `Experience: Combat +2, Forest +1` |

**Cas Horde** : `Tier 2 Horde (3/HP)` → `type:'horde'`, `hordeHp:3`.
La feature Horde doit être nommée `Horde (XdY[+Z])` pour alimenter `valueAlt`.

**Exemple complet adversaire :**
```
Shadow Wolf
Tier 2 Standard
A predatory beast that hunts in darkness.
Motives & Tactics: Ambush prey, retreat when wounded.
HP: 48 | Stress: 4 | Thresholds: 10 / 20
Difficulty: 14 | ATK: +3
Bite: Melee
2d6+2 phy
Experience: Tracking +2, Stealth +2

FEATURES:
Pack Hunter - Passive: When another Shadow Wolf is within Close range, this adversary deals +1d4 damage.
Pounce - Action
If this adversary moved this turn, the target must mark a Stress.
```

**Adversaire Horde :**
```
Skeleton Warriors
Tier 1 Horde (3/HP)
Motives & Tactics: Overwhelm with numbers.
HP: 15 | Stress: 3 | Thresholds: 3 / 8
Difficulty: 12 | ATK: +1
Rusty Blades: Melee
1d4 phy

FEATURES:
Horde (2d4) - Passive: Horde damage when at full strength.
```

---

### Mode `environment`

```
[Nom de l'environnement]
Tier [1-4] [Type]
[Description]
Impulses: texte des impulsions
Difficulty: N
Potential Adversaries: Groupe1 (Acteur1, Acteur2), Acteur3, Acteur4

FEATURES:
[Nom feature] - [Passive|Action|Reaction]: description
```

Types valides : `exploration` | `social` | `traversal` | `event`

**Exemple :**
```
Haunted Crypt
Tier 2 Exploration
Ancient burial chambers filled with restless dead.
Impulses: Awaken the dead, drain life from the living, seal the exits.
Difficulty: 14
Potential Adversaries: Undead (Skeleton Warriors, Shadow Wolf)

FEATURES:
Death Chill - Passive: Any creature that rests here must mark a Stress.
```

---

### Mode `weapon`

**Une ligne principale + lignes de description optionnelles.**

```
[Tier N ]Nom Trait Portée Dés Type Encombrement[ Feature]
[lignes de description optionnelles]
```

| Champ | Valeurs acceptées |
|---|---|
| `Tier N` | optionnel, ex: `Tier 2` |
| Trait | `Agility` `Finesse` `Strength` `Knowledge` `Presence` `Instinct` |
| Portée | `Melee` `Very Close` `Close` `Far` `Very Far` |
| Dégâts | `[N]dN[+/-N] phy[/mag]` — ex: `d8 phy`, `2d6+2 phy/mag`, `d10-1 mag` |
| Encombrement | `One-Handed` `Two-Handed` |
| Feature | texte libre après l'encombrement — mis en `<p><strong>...</strong></p>` |

**Exemples :**
```
Shortbow Agility Far d6 phy Two-Handed

Tier 2 Longsword Strength Melee 2d8+2 phy One-Handed Sharp: +1 damage on critical hits.

Runic Dagger Finesse Very Close d6+1 mag One-Handed Arcane: Spend a Hope to add +1d4 magical damage.
Inscribed with ancient runes.
```

---

### Mode `armor`

**Une ligne principale + lignes de description optionnelles.**

```
[Tier N ]Nom Thresholds Score[ Feature]
[lignes de description optionnelles]
```

Format thresholds : `Major / Severe Score`

```
Gambeson Armor 7 / 16 4

Tier 2 Chainmail Armor 11 / 24 5 Heavy: −1 to Evasion

Dragon Scale Armor 18 / 40 8 Resilient: Reduce physical damage taken by 2.
Forged from dragon scales.
```

---

### Mode `feature`

```
Nom[ - Action|Reaction|Passive]
Description (lignes suivantes)
```

Si le suffixe `- Action/Reaction/Passive` est absent → `featureForm: 'passive'`.

```
Dark Shroud - Action
Spend a Fear. The target becomes Hidden until the end of their next turn.

Regeneration - Passive
At the start of each round, this creature recovers 1d4 HP.

Parry - Reaction
When this creature is hit, it may mark a Stress to reduce damage by 1d6.
```

---

### Mode `domainCard`

**3 lignes obligatoires + description.**

```
Nom
Level N Domaine Type
Recall Cost: N
Description...
```

| Champ | Valeurs |
|---|---|
| Domaine | `Arcana` `Blade` `Bone` `Codex` `Grace` `Midnight` `Sage` `Splendor` `Valor` |
| Type | `Spell` `Ability` `Grimoire` |

```
Arcane Bolt
Level 1 Arcana Spell
Recall Cost: 0
Spend a Hope. Deal 1d8 magical damage to a target within Far range.

Blade Mastery
Level 3 Blade Ability
Recall Cost: 1
Once per session, when you roll a critical hit, deal maximum damage.
```

---

### Mode `loot`

**Séparation par double saut de ligne (ou `===`).**

```
Nom de l'objet
Description...
```

```
Ancient Coin Pouch
A pouch containing 3 gold coins and some foreign currency.

Tattered Map
A hand-drawn map showing a path through the Darkwood. Some parts are smudged.
```

---

### Mode `consumable`

Identique à `loot`. Ajoute automatiquement l'action "Spend Use" (consomme 1 quantité).

```
Healing Potion
When consumed, restore 2d6 HP.

Antidote
Clears all poison effects when consumed. Mark a Stress.
```

---

### Options +Features et +Code (modes adversary/environment et weapon/armor)

**+Features** (toggle dans l'UI) : lors d'un import d'acteur, crée aussi des copies des features en tant qu'Items dans :
`📦 Imported Items / ✨ Adversary Features / {Type} / {Action|Reaction|Passive}`

**+Code** (toggle, modes weapon/armor) : extrait le texte de feature et ouvre un dialogue pour générer du code de compendium. Format détecté : `FeatureName: Description`.

---

## 6. Templates complets (dh-statblock-importer)

Ces objets sont les structures minimales garanties lors de la création par l'importeur.

### Template `adversary`

```javascript
{
  name: "Adversary", type: "adversary",
  img: "systems/daggerheart/assets/icons/documents/actors/dragon-head.svg",
  system: {
    attribution: {}, description: "",
    resistance: {
      physical: { resistance: false, immunity: false, reduction: 0 },
      magical:  { resistance: false, immunity: false, reduction: 0 }
    },
    size: "medium", advantageSources: [], disadvantageSources: [],
    tier: 1, type: "standard", notes: "", difficulty: 1,
    hordeHp: 1, criticalThreshold: 20,
    damageThresholds: { major: 0, severe: 0 },
    resources: {
      hitPoints: { value: 0, max: null },
      stress:    { value: 0, max: null }
    },
    rules: {
      conditionImmunities: { hidden: false, restrained: false, vulnerable: false },
      damageReduction: {
        thresholdImmunities: { minor: false },
        reduceSeverity: { magical: 0, physical: 0 }
      },
      attack: { damage: { hpDamageMultiplier: 1, hpDamageTakenMultiplier: 1 } }
    },
    attack: {
      name: "Attack", _id: "templateId",
      systemPath: "attack", chatDisplay: false,
      type: "attack", baseAction: false,
      range: "melee", target: { type: "any", amount: 1 },
      roll: {
        type: "attack", trait: null, difficulty: null, bonus: null,
        advState: "neutral",
        diceRolling: { multiplier: "prof", flatMultiplier: 1, dice: "d6", compare: null, treshold: null },
        useDefault: false
      },
      areas: [],
      damage: {
        parts: {
          hitPoints: {
            type: ["physical"],
            value: { multiplier: "flat", flatMultiplier: 1, dice: "d6", bonus: null, custom: { enabled: false, formula: "" } },
            applyTo: "hitPoints", resultBased: false,
            valueAlt: { multiplier: "flat", flatMultiplier: 1, dice: "d6", bonus: null, custom: { enabled: false, formula: "" } },
            base: false
          }
        },
        includeBase: false, direct: false
      },
      description: "", originItem: { type: "itemCollection" },
      actionType: "action", triggers: [], cost: [],
      uses: { value: null, max: null, recovery: null, consumeOnSuccess: false },
      effects: [], save: { trait: null, difficulty: null, damageMod: "none" },
      img: "icons/skills/melee/blood-slash-foam-red.webp"
    },
    experiences: {},
    bonuses: {
      roll:   { attack: { bonus:0, dice:[] }, action: { bonus:0, dice:[] }, reaction: { bonus:0, dice:[] } },
      damage: { physical: { bonus:0, dice:[] }, magical: { bonus:0, dice:[] } }
    }
  },
  items: [], effects: [], flags: {}
}
```

### Template `environment`

```javascript
{
  name: "Environment", type: "environment",
  img: "systems/daggerheart/assets/icons/documents/actors/forest.svg",
  system: {
    attribution: {}, description: "",
    tier: 1, difficulty: 11,
    potentialAdversaries: {}, notes: ""
  },
  items: [], effects: [], flags: {}
}
```

### Template `weapon`

```javascript
{
  name: "Weapon", type: "weapon",
  img: "systems/daggerheart/assets/icons/documents/items/battered-axe.svg",
  system: {
    attribution: {}, description: "", quantity: 1, actions: {},
    attached: [], tier: 1, equipped: false, secondary: false,
    burden: "oneHanded", weaponFeatures: [],
    attack: {
      name: "Attack", _id: "templateId", baseAction: true, chatDisplay: false,
      systemPath: "attack", type: "attack",
      range: "melee", target: { type: "any", amount: 1 },
      roll: {
        trait: "agility", type: "attack", difficulty: null, bonus: null,
        advState: "neutral",
        diceRolling: { multiplier: "prof", flatMultiplier: 1, dice: "d6", compare: null, treshold: null },
        useDefault: false
      },
      areas: [],
      damage: {
        parts: {
          hitPoints: {
            type: ["physical"],
            value: { multiplier: "prof", dice: "d8", flatMultiplier: 1, bonus: null, custom: { enabled: false, formula: "" } },
            applyTo: "hitPoints", resultBased: false,
            valueAlt: { multiplier: "flat", flatMultiplier: 1, dice: "d6", bonus: null, custom: { enabled: false, formula: "" } },
            base: false
          }
        },
        includeBase: false, direct: false
      },
      description: "", originItem: { type: "itemCollection" },
      actionType: "action", triggers: [], cost: [],
      uses: { value: null, max: null, recovery: null, consumeOnSuccess: false },
      effects: [], save: { trait: null, difficulty: null, damageMod: "none" }
    },
    rules: { attack: { roll: { trait: null } } }
  },
  effects: [], flags: {}
}
```

### Template `armor`

```javascript
{
  name: "Armor", type: "armor",
  img: "systems/daggerheart/assets/icons/documents/items/chest-armor.svg",
  system: {
    attribution: {}, description: "", quantity: 1, actions: {},
    attached: [], tier: 1, equipped: false,
    armor: { current: 0, max: 0 },
    armorFeatures: [],
    baseThresholds: { major: 0, severe: 0 }
  },
  effects: [], flags: {}
}
```

### Template `feature`

```javascript
{
  name: "Feature", type: "feature",
  img: "systems/daggerheart/assets/icons/documents/items/stars-stack.svg",
  system: {
    attribution: {}, description: "", resource: null, actions: {},
    originItemType: null, multiclassOrigin: false,
    featureForm: "passive"
  },
  effects: [], flags: {}
}
```

### Template `domainCard`

```javascript
{
  name: "Domain Card", type: "domainCard",
  img: "systems/daggerheart/assets/icons/documents/items/card-play.svg",
  system: {
    attribution: {}, description: "", resource: null, actions: {},
    domain: "arcana", level: 1, recallCost: 0, type: "ability",
    inVault: false, vaultActive: false, loadoutIgnore: false, domainTouched: null
  },
  effects: [], flags: {}
}
```

### Template `consumable`

```javascript
{
  name: "Consumable", type: "consumable",
  img: "systems/daggerheart/assets/icons/documents/items/round-potion.svg",
  system: {
    attribution: {}, description: "", quantity: 1,
    actions: {
      [randomID()]: {         // "Spend Use" — toujours présent
        type: "effect", systemPath: "actions", baseAction: false,
        description: "", chatDisplay: true,
        originItem: { type: "itemCollection" }, actionType: "action",
        triggers: [], areas: [], effects: [],
        cost: [{ scalable:false, key:"quantity", value:1, itemId:null, step:null, consumeOnSuccess:false }],
        uses: { value:null, max:"", recovery:null, consumeOnSuccess:false },
        target: { type:"any", amount:null },
        name: "Spend Use", range: ""
      }
    },
    consumeOnUse: true
  },
  effects: [], flags: {}
}
```

### Template `loot`

```javascript
{
  name: "Loot", type: "loot",
  img: "systems/daggerheart/assets/icons/documents/items/open-treasure-chest.svg",
  system: {
    attribution: {}, description: "", quantity: 1, actions: {}
  },
  effects: [], flags: {}
}
```

---

## Notes pour miniDH

### Points d'injection dans la feuille character

CSS sélecteurs à vérifier dans `build/daggerheart.js` avant tout nouveau point d'injection :
- Traits : `.character-traits`, attribut `data-attribute="{slot}"`
- Labels traits : `CONFIG.DH.ACTOR.abilities[slot].label` (clé i18n)

### Flags namespace `minidh.*`

Stocker les données miniDH exclusivement via `actor.setFlag('minidh', 'load.*', ...)` etc. — jamais en `system.*` pour ne pas polluer le modèle DH.

### API système (`game.system.api`)

Disponible au hook `init` :
```javascript
game.system.api.models.actors    // DhAdversary, DhCharacter, ...
game.system.api.models.items     // DHFeature, DHWeapon, ...
game.system.api.documents        // classes Document
game.system.api.macros           // helpers macros
game.system.api.dice             // objets dés custom
game.system.api.fields           // définitions de champs
```

### Hooks DH utiles pour miniDH

```javascript
CONFIG.DH.HOOKS.hooksConfig:
  DHEffectDisplayToggle       // toggle visibilité effet actif
  DHLockedTooltipDismissed    // tooltip dismiss
  DHTagTeamRollStart          // jet en équipe
  DHGroupRollStart            // jet de groupe

Triggers (automatisation) :
  'dualityRoll'               // ← hook clé pour la magie à perte de sort
  'fearRoll'
  'postDamageReduction'
```
