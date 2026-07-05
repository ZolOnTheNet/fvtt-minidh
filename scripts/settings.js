import { MODULE_ID } from './constants.js';

// Table de correspondance par défaut : slot DH -> trait D&D/SD
// CON n'a pas d'équivalent DH ; le repli est configurable séparément.
const DEFAULT_TRAIT_MAPPING = {
  agility:   'dex',
  strength:  'str',
  finesse:   'dex',   // recouvrement intentionnel avec agility
  instinct:  'wis',
  presence:  'cha',
  knowledge: 'int',
};

// Table XP -> palier (données, pas codé en dur)
// À compléter selon la progression miniDH définitive.
const DEFAULT_XP_TIER_TABLE = {
  1:  1,
  2:  2, 3:  2, 4:  2,
  5:  3, 6:  3, 7:  3,
  8:  4, 9:  4, 10: 4,
};

export function registerSettings() {
  // Choix du jeu de traits : A (DH natif) ou B (D&D/SD)
  game.settings.register(MODULE_ID, 'traitSet', {
    name: 'MINIDH.Settings.TraitSet.Name',
    hint: 'MINIDH.Settings.TraitSet.Hint',
    scope: 'world',
    config: true,
    type: String,
    choices: {
      A: 'MINIDH.Settings.TraitSet.OptionA',
      B: 'MINIDH.Settings.TraitSet.OptionB',
    },
    default: 'A',
    onChange: () => window.location.reload(),
  });

  // Table de correspondance DH <-> D&D (JSON éditable, non exposé en config UI directement)
  game.settings.register(MODULE_ID, 'traitMapping', {
    name: 'MINIDH.Settings.TraitMapping.Name',
    hint: 'MINIDH.Settings.TraitMapping.Hint',
    scope: 'world',
    config: false,
    type: Object,
    default: DEFAULT_TRAIT_MAPPING,
  });

  // Règle de repli pour CON (pas d'équivalent DH direct)
  game.settings.register(MODULE_ID, 'conFallback', {
    name: 'MINIDH.Settings.ConFallback.Name',
    hint: 'MINIDH.Settings.ConFallback.Hint',
    scope: 'world',
    config: true,
    type: String,
    choices: {
      strength: 'MINIDH.Settings.ConFallback.Strength',
      instinct: 'MINIDH.Settings.ConFallback.Instinct',
      fixed:    'MINIDH.Settings.ConFallback.Fixed',
    },
    default: 'strength',
  });

  // Table XP -> palier (en données, pas codé en dur)
  game.settings.register(MODULE_ID, 'xpTierTable', {
    name: 'MINIDH.Settings.XpTierTable.Name',
    scope: 'world',
    config: false,
    type: Object,
    default: DEFAULT_XP_TIER_TABLE,
  });

  // Seuil de descente du dé de LOAD : un jet <= seuil fait descendre le dé
  // d'un cran (d20->d12->...->d4->épuisé). Partie 1/3 (non archivées) : 1-2.
  // Une version archivée de la Partie 2 cite 1-3 ; laissé configurable.
  game.settings.register(MODULE_ID, 'loadDiceThreshold', {
    name: 'MINIDH.Settings.LoadDiceThreshold.Name',
    hint: 'MINIDH.Settings.LoadDiceThreshold.Hint',
    scope: 'world',
    config: true,
    type: Number,
    choices: {
      2: 'MINIDH.Settings.LoadDiceThreshold.OneTwo',
      3: 'MINIDH.Settings.LoadDiceThreshold.OneThree',
    },
    default: 2,
  });
}
