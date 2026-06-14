# MiniDH — Plan d'action v0.0.1

> Rédigé le 2026-06-14 | Référence règles : `F:\MesDocs\JDR\DaggerHeart\extensions\Projet_miniDH`

---

## Philosophie du module

MiniDH est un module **personnel**, non distribué publiquement. Son objectif est double :

1. **Surcouche de règles** sur Foundryborne (DH) : traits configurables, LOAD, magie à perte.
2. **Coffre-fort de compendiums sous licence** : accès conditionné par un code, pour des contenus achetés que l'on ne souhaite pas diffuser.

Il ne remplace pas les modules existants — il les complète ou les ignore selon le besoin.

---

## État de l'art (modules existants à ne pas recréer)

| Besoin | Module existant | À utiliser ? |
|---|---|---|
| Art/tokens adversaires | `art-for-daggerheart` | Oui, coexiste bien |
| Gestion/variation adversaires | `daggerheart-advmanager` | Oui, pour le GM |
| Import statblocks texte (batch) | `dh-statblock-importer` | Oui, ne pas recréer |
| Import features depuis compendium | `daggerheart-advmanager` (AM.ImportFeatures) | Oui |

**Conclusion :** MiniDH ne doit PAS recréer d'importeur. `dh-statblock-importer` gère déjà l'import en lot de tous les types (adversaires, items, features, domain cards). La priorité de miniDH est la zone chiffrée et les règles maison.

---

## Fonctionnalités planifiées

### BLOC 1 — Fondation (en cours / partiel)
- [x] Traits configurables set A (DH) / set B (D&D) via i18n
- [x] Mapping trait A↔B + fallback CON
- [x] Table XP → Tier configurable
- [x] Section LOAD injectée dans la feuille character
- [x] Section Magie injectée dans la feuille character
- [x] Flags namespace `minidh.*`

### BLOC 2 — Zone chiffrée (priorité haute)

**Objectif :** En entrant un mot de passe dans les settings du module, déchiffrer des fichiers de contenu sous licence et les importer dans des compendiums persistants du monde Foundry.

---

#### Pourquoi PAS l'approche zip-vers-packs/

Le JS d'un module Foundry tourne dans le navigateur (ou Electron) : **il ne peut pas écrire dans `modules/minidh/packs/` via le système de fichiers**. `FilePicker.upload()` écrit dans userData, pas dans les répertoires de modules. Et même si on y arrivait, les packs LevelDB doivent être déclarés dans `module.json` au démarrage — un rechargement complet de Foundry serait obligatoire à chaque import. Trop lourd pour un usage régulier.

`dh-statblock-importer` n'est pas non plus la bonne prise ici : il parse du **texte brut** (statblocks). Le contenu sous licence est mieux stocké en JSON structuré (format natif Foundry), pas retranscrit en texte à re-parser.

---

#### Approche retenue : JSON chiffré → Compendium monde (AES-GCM + `crypto.subtle`)

```
[Offline] Contenu exporté de Foundry (JSON) → script de chiffrement → fichier .enc commité sur git
[Runtime] Mot de passe dans settings → crypto.subtle déchiffre → CompendiumCollection.createCompendium() → pack.importDocuments()
```

Le compendium créé vit dans le monde Foundry (stocké dans `worlds/{world}/packs/`). **Il persiste — on n'a pas besoin de re-saisir le mot de passe à chaque session**, seulement lors du premier déverrouillage ou si le monde est réinitialisé.

---

#### Flux complet

**Étape 1 — Préparation du contenu (offline, une seule fois par contenu)**

1. Créer/importer le contenu dans Foundry normalement (via dh-statblock-importer ou à la main).
2. Exporter le compendium en JSON via Foundry (clic droit → Export → JSON). On obtient un tableau de documents : `[{name, type, system, items, ...}, ...]`.
3. Chiffrer ce JSON avec un script Python one-shot (voir ci-dessous).
4. Commiter le fichier `.enc` dans git. Le contenu en clair n'est **jamais** commité.

Script de chiffrement Python (one-shot, hors Foundry) :
```python
# pip install cryptography
import os, json, base64
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

password = b"mon-mot-de-passe-secret"
data     = open("content.json", "rb").read()

salt  = os.urandom(16)   # 16 octets
nonce = os.urandom(12)   # 12 octets GCM

kdf = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=600_000)
key = kdf.derive(password)
ct  = AESGCM(key).encrypt(nonce, data, None)

# Format du fichier : salt(16) + nonce(12) + ciphertext → base64
open("content.enc", "w").write(base64.b64encode(salt + nonce + ct).decode())
```

Le `.enc` est un fichier texte base64, petit, commitable. Le contenu en clair va dans `.gitignore`.

---

**Étape 2 — Déchiffrement dans Foundry (runtime, `scripts/unlock.js`)**

`crypto.subtle` est disponible nativement dans le navigateur / Electron — **zéro dépendance externe**.

```javascript
// scripts/unlock.js
export async function decryptVaultFile(base64Data, password) {
    const bytes  = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
    const salt   = bytes.slice(0, 16);
    const nonce  = bytes.slice(16, 28);
    const ct     = bytes.slice(28);

    const keyMaterial = await crypto.subtle.importKey(
        "raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]
    );
    const key = await crypto.subtle.deriveKey(
        { name: "PBKDF2", salt, iterations: 600_000, hash: "SHA-256" },
        keyMaterial,
        { name: "AES-GCM", length: 256 },
        false, ["decrypt"]
    );
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: nonce }, key, ct);
    return JSON.parse(new TextDecoder().decode(plain));
    // Erreur si mauvais mot de passe → AES-GCM échoue sur l'authentification
}
```

---

**Étape 3 — Création du compendium monde (`scripts/compendium-vault.js`)**

```javascript
// scripts/compendium-vault.js
import { decryptVaultFile } from "./unlock.js";

const VAULT_FILES = [
    { path: "modules/minidh/vault/licensed-adversaries.enc", type: "Actor",  label: "MiniDH — Adversaires sous licence" },
    { path: "modules/minidh/vault/licensed-items.enc",        type: "Item",   label: "MiniDH — Items sous licence" },
];

export async function unlockVault(password) {
    let anyCreated = false;

    for (const entry of VAULT_FILES) {
        // Récupérer le fichier .enc via fetch (il est dans le module, donc accessible)
        const response = await fetch(entry.path);
        if (!response.ok) continue;
        const base64 = await response.text();

        let documents;
        try {
            documents = await decryptVaultFile(base64, password);
        } catch {
            ui.notifications.error(`MiniDH : mot de passe incorrect ou fichier corrompu.`);
            return false;
        }

        // Créer ou retrouver le compendium monde
        const packName = entry.path.split("/").pop().replace(".enc", "");
        let pack = game.packs.find(p => p.metadata.name === packName && p.metadata.packageType === "world");

        if (!pack) {
            pack = await CompendiumCollection.createCompendium({
                name:  packName,
                label: entry.label,
                type:  entry.type,
                // packageType: "world" implicite
            });
        }

        await pack.importDocuments(documents);
        anyCreated = true;
        console.log(`MiniDH | Vault : ${documents.length} documents importés dans "${entry.label}"`);
    }

    if (anyCreated) {
        await game.settings.set("minidh", "vaultUnlocked", true);
        ui.notifications.info("MiniDH : contenu sous licence déverrouillé !");
    }
    return anyCreated;
}
```

---

#### Structure des fichiers vault

```
minidh/
├── vault/
│   ├── licensed-adversaries.enc   ← commité (chiffré, illisible sans mdp)
│   ├── licensed-items.enc         ← commité (chiffré)
│   └── .gitignore                 ← ignore *.json (sources en clair, jamais commitées)
```

`.gitignore` dans `vault/` :
```
*.json
```

---

#### Settings à ajouter dans `settings.js`

| Setting | scope | config | type | Description |
|---|---|---|---|---|
| `vaultPassword` | `world` | `true` | `String` | Mot de passe (champ texte, type password) |
| `vaultUnlocked` | `world` | `false` | `Boolean` | Flag : déverrouillage déjà effectué dans ce monde |

Le setting `vaultPassword` est utilisé une fois pour déclencher l'import, puis peut être vidé — le compendium monde persiste indépendamment.

---

#### Points d'attention

- La "protection" est cryptographique (AES-256-GCM, PBKDF2 600k itérations) — pas juste de l'obfuscation. Quelqu'un avec le fichier `.enc` et sans le mot de passe ne peut pas lire le contenu.
- Quelqu'un avec **accès disque direct au monde Foundry** peut lire les compendiums une fois déverrouillés (LevelDB du monde). C'est acceptable pour l'usage solo.
- Chaque contenu sous licence = un fichier `.enc` distinct (granularité par achat).
- `dh-statblock-importer` reste l'outil pour importer depuis du **texte brut** (PDFs, copy-paste). Le vault est pour du contenu déjà structuré en JSON Foundry.

---

#### Tâches

- [ ] Créer `minidh/vault/` avec `.gitignore`
- [ ] `scripts/unlock.js` — `decryptVaultFile(base64, password)`
- [ ] `scripts/compendium-vault.js` — `unlockVault(password)` + manifest `VAULT_FILES`
- [ ] Ajouter settings `vaultPassword` + `vaultUnlocked` dans `settings.js`
- [ ] Appeler `unlockVault()` dans `minidh.js` au hook `ready` si `vaultPassword` non vide et `vaultUnlocked` false
- [ ] Script Python offline `tools/encrypt_vault.py` (utilitaire de préparation, non-runtime)
- [ ] Documenter le format d'export Foundry attendu en entrée du script Python

### BLOC 3 — Règles LOAD (partiel)

- [ ] Logique de slots LOAD dans `sheet-inject.js` (affichage seul → interactif)
- [ ] Calcul de capacité LOAD selon la classe/traits
- [ ] Drag-and-drop items → slots LOAD
- [ ] Persistance via flags `minidh.load.*`

### BLOC 4 — Magie à perte de sort

- [ ] Hook sur `dualityRoll` (système DH) pour détecter les jets de sort ratés
- [ ] Marquage du sort comme épuisé (`minidh.magic.exhausted[]`)
- [ ] Récupération de sorts (repos, règles maison)
- [ ] UI dans la section Magie de la feuille

### BLOC 5 — Compendiums sous licence (contenus)

Les compendiums à protéger (à lister ici au fur et à mesure) :
- [ ] À définir selon les achats

---

## Architecture technique — ajouts prévus

```
minidh/
├── scripts/
│   ├── minidh.js           (existant — point d'entrée)
│   ├── flags.js            (existant)
│   ├── settings.js         (existant — à étendre : vaultPassword, vaultUnlocked)
│   ├── sheet-inject.js     (existant — à compléter)
│   ├── traits.js           (existant)
│   ├── unlock.js           (NOUVEAU — decryptVaultFile via crypto.subtle)
│   └── compendium-vault.js (NOUVEAU — unlockVault + manifest VAULT_FILES)
├── vault/                  (NOUVEAU — fichiers .enc commités, sources .json gitignorées)
│   ├── .gitignore          (ignore *.json — sources en clair jamais commitées)
│   └── *.enc               (un fichier par contenu sous licence)
├── tools/
│   └── encrypt_vault.py    (script Python offline, hors-runtime, pour préparer les .enc)
└── docs/
    ├── fvtt_modules_explorations.md
    └── fvtt_minidh_planv001.md
```

**Remarque :** le dossier `packs/` n'est PAS utilisé pour le vault. Les compendiums déverrouillés sont créés dans le monde Foundry (`worlds/{world}/packs/`), pas dans le module. Pas besoin de déclarer des packs dans `module.json`.

---

## Question : renommer le module GitHub (`minidh` → `fvtt-minidh`)

### Est-ce facile ?

**Oui, techniquement simple** sur GitHub :
`Settings > General > Repository name → fvtt-minidh → Rename`

GitHub crée une **redirection automatique** de l'ancien vers le nouvel URL pour les clones/forks existants. Ça tient tant que personne d'autre ne crée un repo du même nom.

### Ce qu'il faut aussi mettre à jour

| Fichier | Champ | Valeur actuelle | Nouvelle valeur |
|---|---|---|---|
| `module.json` | `id` | `minidh` | `fvtt-minidh` |
| `module.json` | `url` | _(GitHub URL)_ | Mettre à jour |
| `module.json` | `manifest` | _(URL raw manifest)_ | Mettre à jour |
| `module.json` | `download` | _(URL release zip)_ | Mettre à jour |
| Tous les scripts | `MODULE_ID` / littéraux | `"minidh"` | `"fvtt-minidh"` |
| `lang/fr.json` + `lang/en.json` | Clés i18n préfixées | `MINIDH.*` | inchangé (clés i18n ≠ module id) |

### Impact sur Foundry

Changer l'`id` dans `module.json` équivaut à un **nouveau module** pour Foundry :
- Les settings enregistrés sous `game.settings.get("minidh", ...)` seront perdus (namespace différent).
- Les flags `minidh.*` sur les acteurs resteront mais ne seront plus lus par le module.

**Recommandation :** Si le module est en développement actif et pas encore installé en prod, renommer maintenant. Si des données de jeu existent déjà avec les flags `minidh.*`, créer une migration one-shot avant de changer l'id.

### Verdict

Renommer le repo GitHub = 30 secondes.
Renommer l'id du module = migration à prévoir si données existantes.
Pour un module perso en dev : **faire le changement maintenant** avant d'avoir des données à migrer.

---

## Prochaines étapes immédiates

1. Décider si on renomme en `fvtt-minidh` maintenant (avant données prod).
2. Implémenter `scripts/unlock.js` (BLOC 2 — priorité haute).
3. Déclarer les premiers packs protégés dans `module.json`.
4. Compléter la logique LOAD interactive (BLOC 3).
