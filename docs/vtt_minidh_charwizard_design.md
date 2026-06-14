# Assistant de création de personnage miniDH — Document de conception

> Rédigé le 2026-06-14 | Système `daggerheart` v2.3.4 | Foundry v14.364

---

## 1. Analyse d'extensibilité du wizard DH natif

Avant de concevoir quoi que ce soit, audit technique complet de `DhCharacterCreation`.

### Résultat : la classe est un monolithe fermé

| Point d'extension | Résultat | Détail |
|---|---|---|
| Hooks Foundry spécifiques | ❌ Aucun | Zéro `Hooks.call` dans toute la classe |
| `static PARTS` | ⚠️ Sous-classe seulement | Objet littéral statique, non hookable via lib-wrapper |
| `static TABS` + `_getTabs()` | ❌ Hardcodé | 7 onglets codés en dur, switch case séquentiel |
| `getUpdateVisibility()` | ❌ Hardcodé | 7 cases exactement, aucune extension possible |
| `finish()` | ❌ Auto-contenu | Aucun hook avant/après, ordre de création figé |
| `_prepareContext()` | ❌ Aucun merge | Contexte construit uniquement depuis `this.setup` |
| `needsCharacterSetup` getter | ❌ Boolean fixe | Vérifie class + subclass + ancestry + community |
| Hook `renderDhCharacterCreation` | ❌ Inexistant | ApplicationV2 ne génère pas de hook par classe |
| Accessibilité depuis un module | ✅ Exportée | `game.system.api.applications.characterCreation.CharacterCreation` |
| Sous-classable | ✅ Oui | Mais l'instanciation reste dans la CharacterSheet |

**Conclusion : la seule approche viable est la sous-classe complète avec interception de l'instanciation.**

### Comment le wizard est instancié (ligne 22866 du build)

```javascript
// Dans CharacterSheet (la feuille de personnage)
return new DhCharacterCreation(this.document).render({ force: true });
```

Un module peut intercepter cette ligne avec **lib-wrapper** sur la méthode de la CharacterSheet qui l'appelle, pour substituer sa propre sous-classe.

---

## 2. Stratégie retenue pour miniDH

### Principe de base

MiniDH se base toujours sur le système DH (Foundryborne). Les personnages joueurs gardent la structure DH complète : traits DH, cartes de domaine, HP/seuils, Espoir/Peur, maîtrise. Ce que miniDH ajoute :

- **Portage de contenu** : classes, ascendances, communautés, cartes adaptées à d'autres univers (via vault chiffré ou compendiums monde).
- **Étapes supplémentaires** dans le wizard : spécifiques à l'univers de jeu (secrets, allégeances, pouvoirs psioniques, etc.).
- **Contenu LOAD** : configuration initiale des slots d'inventaire.

### Architecture : `MiniDhCharacterCreation extends DhCharacterCreation`

```javascript
// scripts/wizard.js
const DhCC = game.system.api.applications.characterCreation.CharacterCreation;

export class MiniDhCharacterCreation extends DhCC {

    // Étapes supplémentaires déclarées par l'univers actif
    static get EXTRA_PARTS() {
        return game.settings.get('minidh', 'universeSteps') ?? [];
    }

    static get PARTS() {
        return {
            ...super.PARTS,
            ...MiniDhCharacterCreation._buildExtraParts()
        };
    }

    static get TABS() {
        return {
            ...super.TABS,
            ...MiniDhCharacterCreation._buildExtraTabs()
        };
    }
}
```

### Interception de l'instanciation via lib-wrapper

```javascript
// Dans minidh.js, hook 'init'
Hooks.once('init', () => {
    libWrapper.register('minidh',
        'daggerheart.applications.CharacterSheet.prototype._openCharacterCreation',
        function(wrapped, ...args) {
            // Remplacer l'instance DH par la nôtre si un univers miniDH est actif
            if (game.settings.get('minidh', 'activeUniverse') !== 'none') {
                return new MiniDhCharacterCreation(this.document).render({ force: true });
            }
            return wrapped(...args);
        }, 'MIXED'
    );
});
```

> **Note :** le nom exact de la méthode à wrapper est à confirmer dans `build/daggerheart.js` — chercher la ligne `new DhCharacterCreation(this.document)`.

---

## 3. Les 7 étapes DH — ce qu'il faut pour les alimenter en contenu tiers

Avant d'ajouter des étapes, il faut que les 7 étapes DH fonctionnent avec du contenu miniDH (classes/ascendances/communautés pour d'autres univers). Voici ce que chaque item doit contenir pour que le wizard DH l'accepte.

### 3.1 Classe — schéma requis par le wizard

Le wizard lit ces champs depuis `class.system.*` :

```javascript
system: {
  // Domaines disponibles pour les cartes (étape 6)
  domains: ['arcana', 'blade'],        // ← doit matcher CONFIG.DH.DOMAIN.domains
                                        //   ou les domaines homebrew

  // Guide de personnage — utilisé pour les suggestions
  characterGuide: {
    suggestedTraits: {
      agility: 'modifier-name',        // suggestions de traits (étape 4)
      strength: 'modifier-name',
      // ...les 6 traits
    },
    suggestedArmor: { uuid },          // suggestion armure (étape 7)
    suggestedPrimaryWeapon: { uuid },  // suggestion arme principale
    suggestedSecondaryWeapon: { uuid } // suggestion arme secondaire
  },

  // Inventaire de départ (étape 7)
  inventory: {
    take: [{ uuid }],                  // items donnés automatiquement
    choiceA: [{ uuid }, { uuid }],     // choix A (l'un ou l'autre)
    choiceB: [{ uuid }, { uuid }]      // choix B
  },

  // Sous-classes liées (filtrage étape 1)
  // Le wizard filtre les subclasses dont system.class === class.name
}
```

**Pour un portage d'univers :** créer des items `class` dans un compendium miniDH avec ces champs remplis. Les domaines peuvent rester DH (arcana, blade...) ou utiliser des domaines homebrew ajoutés via les settings du système.

### 3.2 Ascendance — schéma requis

Le wizard lit :

```javascript
system: {
  // Features de l'ascendance (créées comme items embedded sur le PJ)
  primaryFeature: { uuid },     // feature principale
  secondaryFeature: { uuid },   // feature secondaire (si mixte)

  // Description affichée dans le wizard
  description: HTMLField
}
```

**Pour un portage :** créer des items `ancestry` avec leurs `feature` items associés dans le même compendium.

### 3.3 Communauté — schéma requis

```javascript
system: {
  description: HTMLField
  // Le wizard ne lit pas grand chose d'autre — structure très légère
  // Les features de communauté sont des items embedded
}
```

**La communauté est l'item le plus simple à porter** pour un autre univers : juste un nom, une description, et les items qui en découlent.

### 3.4 Cartes de domaine — contraintes

Le wizard **filtre les cartes** selon :
- `system.level <= 1` (niveau 1 seulement)
- `system.domain` dans les domaines de la classe sélectionnée

**Domaines disponibles :** 9 natifs DH (arcana, blade, bone, codex, grace, midnight, sage, splendor, valor). Des domaines homebrew peuvent être ajoutés via les settings du système DH — l'importer `dh-statblock-importer` lit déjà ces domaines custom via `CONFIG.Item.dataModels.domainCard.schema.fields.domain.choices()`.

**Stratégie pour un univers non-DH :**
- Option 1 : mapper les capacités de l'univers sur les domaines DH existants (ex : "arcane SD" → `arcana`).
- Option 2 : créer des domaines homebrew dans les settings DH, puis créer les cartes avec ces domaines.
- Option 3 : si l'univers n'a pas de cartes de domaine, override de l'étape 6 dans la sous-classe pour la sauter ou la remplacer.

### 3.5 Sous-classes

```javascript
system: {
  class: 'NomDeLaClasseParente',  // utilisé pour le filtrage dans le wizard
  description: HTMLField
}
```

---

## 4. Ajout d'étapes supplémentaires — architecture

### Principe : config d'univers déclarative

Chaque "univers" miniDH est déclaré comme un objet de configuration. MiniDH lit l'univers actif et construit dynamiquement les étapes supplémentaires.

```javascript
// scripts/universes.js — registre des univers
export const UNIVERSES = {

    'none': {
        id: 'none',
        label: 'DH Standard',
        extraSteps: []
    },

    'k2': {
        id: 'k2',
        label: 'K2 — Monde de K2',
        extraSteps: [
            {
                id: 'secrets',
                label: 'Secrets',
                tabIcon: 'fas fa-eye-slash',
                template: 'modules/minidh/templates/wizard/steps/secrets.hbs',
                required: true,           // doit être rempli pour finir
                validate: (setup) => setup.secret?.uuid != null,
                finalize: async (actor, setup) => {
                    // ce qui est écrit sur l'acteur à la clôture
                    await actor.setFlag('minidh', 'secret', setup.secret.uuid);
                    // créer l'item Secret comme embedded document
                    if (setup.secret?.uuid) {
                        const doc = await fromUuid(setup.secret.uuid);
                        if (doc) await actor.createEmbeddedDocuments('Item', [doc.toObject()]);
                    }
                }
            }
        ]
    },

    'custom': {
        id: 'custom',
        label: 'Univers personnalisé',
        extraSteps: []   // à remplir par l'utilisateur
    }
};
```

### Sélection de l'univers actif

Setting monde miniDH :
```javascript
game.settings.register('minidh', 'activeUniverse', {
    name: 'MINIDH.Settings.Universe.Name',
    hint: 'MINIDH.Settings.Universe.Hint',
    scope: 'world',
    config: true,
    type: String,
    choices: Object.fromEntries(Object.values(UNIVERSES).map(u => [u.id, u.label])),
    default: 'none',
    onChange: () => window.location.reload()
});
```

---

## 5. Implémentation de la sous-classe — méthodes à surcharger

### 5.1 `static get PARTS` — ajouter les templates des étapes supplémentaires

```javascript
static get PARTS() {
    const base = super.PARTS;
    const universe = UNIVERSES[game.settings.get('minidh', 'activeUniverse')] ?? UNIVERSES.none;

    const extraParts = {};
    for (const step of universe.extraSteps) {
        extraParts[step.id] = { template: step.template };
    }

    // Étape miniDH standard (LOAD + résumé) — toujours présente
    return {
        ...base,
        'minidh-setup': { template: 'modules/minidh/templates/wizard/steps/minidh-setup.hbs' },
        ...extraParts
    };
}
```

### 5.2 `static get TABS` — ajouter les onglets

```javascript
static get TABS() {
    const base = super.TABS;   // les 7 onglets DH
    const universe = UNIVERSES[game.settings.get('minidh', 'activeUniverse')] ?? UNIVERSES.none;

    const extraTabs = {};
    universe.extraSteps.forEach((step, idx) => {
        extraTabs[step.id] = {
            active: false, cssClass: '',
            group: 'setup', id: step.id,
            label: step.label,
            icon: step.tabIcon ?? 'fas fa-star'
        };
    });

    return {
        ...base,
        'minidh-setup': {
            active: false, cssClass: '',
            group: 'setup', id: 'minidh-setup',
            label: 'MiniDH', icon: 'fas fa-cog'
        },
        ...extraTabs
    };
}
```

### 5.3 `getUpdateVisibility()` — prolonger la progression

```javascript
getUpdateVisibility() {
    const base = super.getUpdateVisibility();   // renvoie 1-7
    const universe = UNIVERSES[game.settings.get('minidh', 'activeUniverse')] ?? UNIVERSES.none;
    const totalExtraSteps = universe.extraSteps.length + 1; // +1 pour minidh-setup

    // Si le wizard DH n'est pas encore à l'étape 7, laisser DH gérer
    if (base < 7) return base;

    // Étape 8 : minidh-setup (LOAD + sorts de départ)
    if (this.setup.visibility === 7) {
        return 8;   // avancer toujours (pas de validation obligatoire ici)
    }

    // Étapes 9+ : étapes d'univers
    for (let i = 0; i < universe.extraSteps.length; i++) {
        const stepVisibility = 8 + i + 1;   // 9, 10, 11...
        if (this.setup.visibility === stepVisibility - 1) {
            const step = universe.extraSteps[i];
            if (!step.required || step.validate(this.setup)) {
                return stepVisibility;
            }
            return stepVisibility - 1;   // bloquer si requis et non rempli
        }
    }

    return 8 + totalExtraSteps;   // dernière étape atteinte
}
```

### 5.4 `_getTabs()` — désactiver les onglets supplémentaires

```javascript
_getTabs(tabs) {
    const result = super._getTabs(tabs);   // les 7 onglets DH gérés
    const universe = UNIVERSES[game.settings.get('minidh', 'activeUniverse')] ?? UNIVERSES.none;
    const vis = this.setup.visibility;

    // Onglet minidh-setup : visible seulement à partir de l'étape 8
    if (result['minidh-setup']) {
        result['minidh-setup'].disabled = vis < 8;
        result['minidh-setup'].active = vis === 8;
    }

    // Onglets d'univers : 9, 10, ...
    universe.extraSteps.forEach((step, idx) => {
        const stepVis = 9 + idx;
        if (result[step.id]) {
            result[step.id].disabled = vis < stepVis;
            result[step.id].active = vis === stepVis;
        }
    });

    return result;
}
```

### 5.5 `finish()` — appel du parent + finalisation miniDH

```javascript
static async finish(event, button) {
    // 1. Laisser DH créer tous ses items et écrire ses données
    await super.finish(event, button);

    // 2. Finalisation miniDH : LOAD initial
    const loadCapacity = this.setup.minidhLoadCapacity ?? 4;
    await this.character.setFlag('minidh', 'load.capacity', loadCapacity);
    await this.character.setFlag('minidh', 'load.slots', []);

    // 3. Sorts de départ (si définis)
    if (this.setup.minidhStartingSpells?.length > 0) {
        await this.character.setFlag('minidh', 'magic.memorized', this.setup.minidhStartingSpells);
        await this.character.setFlag('minidh', 'magic.exhausted', []);
    }

    // 4. Finalisation par étapes d'univers
    const universe = UNIVERSES[game.settings.get('minidh', 'activeUniverse')] ?? UNIVERSES.none;
    for (const step of universe.extraSteps) {
        await step.finalize(this.character, this.setup);
    }

    // 5. Marquer la création comme terminée
    await this.character.setFlag('minidh', 'characterSetupDone', true);
}
```

---

## 6. Étape 8 — Configuration miniDH (toujours présente)

**Template :** `modules/minidh/templates/wizard/steps/minidh-setup.hbs`

### Contenu de l'étape

#### Section LOAD initial

Capacité calculée automatiquement depuis les traits DH sélectionnés à l'étape 4 :

```javascript
// Dans _prepareContext(), ajout au contexte pour l'onglet minidh-setup
const strengthMod = this.setup.traits?.strength?.value ?? 0;   // modificateur choisi
const suggestedLoad = Math.floor(strengthMod) + 4;             // base + force (à valider avec Projet_miniDH)

context.minidhSetup = {
    suggestedLoadCapacity: suggestedLoad,
    loadCapacity: this.setup.minidhLoadCapacity ?? suggestedLoad,
    hasSpells: Object.values(this.setup.domainCards ?? {}).some(c => c.uuid)
};
```

Affichage :
- Valeur calculée surlignée + champ numérique pour override.
- Explication : "Votre capacité LOAD détermine combien d'objets vous pouvez porter efficacement."

#### Section Sorts de départ (conditionnelle)

Apparaît uniquement si des cartes de domaine ont été sélectionnées à l'étape 6.

- Liste des cartes de domaine choisies.
- Pour chaque carte, checkbox "Mémoriser à la création ?".
- Nombre max suggéré (à définir selon règles miniDH).
- Stockage dans `this.setup.minidhStartingSpells = [uuid, ...]`.

---

## 7. Exemple complet — Étape "Secrets" pour l'univers K2

### Concept

Dans l'univers K2, chaque personnage possède un **Secret** : une vérité cachée sur son passé, ses capacités ou ses allégeances. Le Secret est un item spécial qui peut avoir des effets mécaniques (bonus situationnels, restrictions de comportement, révélations de jeu).

### Item `secret` — schéma suggéré

Comme le système DH n'a pas de type `secret`, deux options :

**Option A — utiliser le type `feature`** (plus simple) :
```javascript
{
  name: "Mon Secret",
  type: "feature",
  system: {
    featureForm: "passive",
    description: "<p>Description du secret...</p>"
  },
  flags: {
    'minidh': {
      itemSubtype: 'secret',
      secretLevel: 1,         // degré de dangerosité/importance
      revealed: false         // révélé en jeu ?
    }
  }
}
```

**Option B — stocker en flag uniquement** (plus léger, pas d'item embedded) :
```javascript
actor.setFlag('minidh', 'secret', {
    uuid: 'uuid-de-la-carte-secret',
    name: 'Mon Secret',
    description: '...',
    level: 1,
    revealed: false
})
```

L'option A est recommandée pour que le secret soit visible dans l'interface DH standard (feuille de personnage, onglet features).

### Template `secrets.hbs`

```handlebars
{{!-- modules/minidh/templates/wizard/steps/secrets.hbs --}}
<div class="minidh-wizard-step secrets-step">
    <h2>{{localize "MINIDH.Wizard.Secrets.Title"}}</h2>
    <p class="hint">{{localize "MINIDH.Wizard.Secrets.Hint"}}</p>

    {{!-- Carte secret sélectionnée --}}
    <div class="secret-card-zone {{#unless setup.secret.uuid}}empty{{/unless}}"
         data-drop-zone="secret">
        {{#if setup.secret.uuid}}
            <img src="{{setup.secret.img}}" class="secret-portrait">
            <div class="secret-name">{{setup.secret.name}}</div>
            <div class="secret-desc">{{{setup.secret.system.description}}}</div>
            <button type="button" data-action="clearSecret">
                {{localize "MINIDH.Wizard.Clear"}}
            </button>
        {{else}}
            <p>{{localize "MINIDH.Wizard.Secrets.DropHere"}}</p>
        {{/if}}
    </div>

    {{!-- Bouton ouvrir compendium secrets --}}
    <button type="button" data-action="viewSecretCompendium">
        <i class="fas fa-eye-slash"></i>
        {{localize "MINIDH.Wizard.Secrets.Browse"}}
    </button>
</div>
```

### Déclaration dans `UNIVERSES.k2`

```javascript
'k2': {
    id: 'k2',
    label: 'K2 — Les Terres de K2',
    extraSteps: [
        {
            id: 'secrets',
            label: 'Secret',
            tabIcon: 'fas fa-eye-slash',
            template: 'modules/minidh/templates/wizard/steps/secrets.hbs',
            required: true,
            validate: (setup) => !!setup.secret?.uuid,

            // Actions supplémentaires pour cet onglet
            actions: {
                viewSecretCompendium: async function() {
                    // Ouvrir le compendium des secrets K2
                    const pack = game.packs.find(p => p.metadata.name === 'k2-secrets');
                    if (pack) pack.render(true);
                },
                clearSecret: function() {
                    this.setup.secret = {};
                    this.render();
                }
            },

            // Drop handler pour cet onglet
            onDrop: async function(data) {
                const doc = await fromUuid(data.uuid);
                if (!doc) return;
                if (doc.type !== 'feature') return;
                if (doc.flags?.minidh?.itemSubtype !== 'secret') {
                    ui.notifications.warn("Cet item n'est pas un Secret K2.");
                    return;
                }
                this.setup.secret = doc.toObject();
                this.render();
            },

            // Ce qui est écrit sur le personnage à la clôture
            finalize: async (actor, setup) => {
                if (!setup.secret?.uuid) return;
                const doc = await fromUuid(setup.secret.uuid);
                if (doc) {
                    await actor.createEmbeddedDocuments('Item', [doc.toObject()]);
                }
                await actor.setFlag('minidh', 'secret.revealed', false);
                await actor.setFlag('minidh', 'secret.level', doc.flags?.minidh?.secretLevel ?? 1);
            }
        }
    ]
}
```

---

## 8. Autres exemples d'étapes d'univers possibles

| Univers | Étape | Type de données | Stockage |
|---|---|---|---|
| K2 | Secrets | Item `feature` avec flag `secret` | Item embedded + flags |
| K2 | Allégeances | Choix parmi factions (texte) | Flag `minidh.allegiance` |
| Monde fantastique | Pouvoirs psioniques | Items `domainCard` type custom | Items embedded |
| Steampunk | Implants cybernétiques | Items avec slots LOAD spéciaux | Items embedded + flags LOAD |
| Horreur | Traumatismes de départ | Conditions initiales | Items embedded (active effects) |
| Épique | Bénédiction divine | Item `feature` unique par dieu | Item embedded |

Chaque étape est entièrement décrite dans son entrée `UNIVERSES`, le wizard ne sait pas ce qu'il y a dedans — il appelle juste `validate()` et `finalize()`.

---

## 9. Portage de contenu — workflow complet

### Pour créer un pack de classes pour un univers X

1. **Partir du schéma DH** (section 3 de ce document) pour créer les items `class`.
2. Créer dans Foundry (ou via `dh-statblock-importer`) :
   - Les items `class` avec `characterGuide`, `inventory`, et la liste de domaines.
   - Les items `subclass` avec `system.class = 'NomDeLaClasse'`.
   - Les items `ancestry` avec `primaryFeature` et `secondaryFeature` pointant vers des items `feature`.
   - Les items `community`.
   - Les cartes de domaine avec les bons domaines (DH natifs ou homebrew).
3. Exporter le compendium Foundry en JSON.
4. **Chiffrer avec le script Python** (`tools/encrypt_vault.py`).
5. Placer le `.enc` dans `minidh/vault/`.
6. Déclarer dans `scripts/compendium-vault.js` (VAULT_FILES).

### Domaines homebrew pour un univers

Si l'univers n'utilise pas les 9 domaines DH standard :

```javascript
// Setting système DH pour domaines custom (déjà supporté par le système)
game.settings.set('daggerheart', 'homebrewDomains', [
    { key: 'shadow', label: 'Ombre' },
    { key: 'storm',  label: 'Tempête' },
    { key: 'forge',  label: 'Forge' }
]);
// Ces domaines apparaissent alors dans les choix de domainCard
// et dans le filtrage du wizard étape 6
```

---

## 10. Fichiers à créer

```
minidh/
├── scripts/
│   ├── wizard.js               // MiniDhCharacterCreation extends DhCC
│   ├── wizard-steps.js         // Logique des onglets supplémentaires
│   └── universes.js            // Registre UNIVERSES + config par univers
├── templates/
│   └── wizard/
│       └── steps/
│           ├── minidh-setup.hbs    // Étape 8 — LOAD + sorts de départ
│           └── secrets.hbs         // Exemple K2 (et futurs univers)
└── lang/
    └── (fr.json / en.json)         // Clés MINIDH.Wizard.* à ajouter
```

## 11. Risques et points de vigilance

| Risque | Impact | Mitigation |
|---|---|---|
| Mise à jour DH change `_openCharacterCreation` | Casse le wrapper lib-wrapper | Versionner la dépendance DH dans module.json, tester à chaque mise à jour |
| Mise à jour DH change structure de `setup` interne | `super.finish()` et `getUpdateVisibility()` cassés | Tester sur branche dev avant mise à jour prod |
| `super.PARTS` est un getter dynamique dans une future version | Collision de propriétés | Surveiller les changelogs DH |
| Items `secret` inexistants dans un monde non-K2 | `fromUuid` silencieux | Guard `if (!doc) return` dans `finalize()` |
| Deux extras steps avec le même `id` | Collision dans PARTS/TABS | Valider les IDs dans `universes.js` au `ready` |

## 12. Priorisation

### Phase 1 — Fondation (priorité immédiate)
- [ ] `universes.js` avec `UNIVERSES = { none: {...} }` (univers vide)
- [ ] `wizard.js` : sous-classe minimale + interception lib-wrapper
- [ ] Étape 8 (`minidh-setup.hbs`) : LOAD initial seulement
- [ ] `finish()` override : écriture flags LOAD

### Phase 2 — Premier univers (K2 ou autre)
- [ ] Ajouter entrée K2 dans `UNIVERSES`
- [ ] Template `secrets.hbs`
- [ ] Pack de secrets K2 dans le vault (chiffré)
- [ ] Contenu K2 : classes, ascendances, communautés adaptées

### Phase 3 — Sorts de départ
- [ ] Section sorts dans `minidh-setup.hbs` (après vault peuplé)
- [ ] Logique `minidhStartingSpells` dans `finish()`
