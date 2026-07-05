import { MODULE_ID } from './constants.js';

// Namespace des flags miniDH : actor.getFlag(MODULE_ID, FLAGS.xxx)
export const FLAGS = {
  // Système LOAD (inventaire à slots + dés consommables façon Shadowdark)
  // Array<{ nom: string, dice: Array<number>, capacite?: number }>
  // dice : piles de dés restants pour cette ressource (20/12/10/8/6/4).
  // Un seul élément = dé simple. Deux éléments identiques = ressource
  // abondante (double dé) : dice[0] est actif, dice[1] ne bouge pas tant
  // que dice[0] n'est pas épuisé (retiré du tableau).
  // Tableau vide = ressource totalement épuisée.
  LOAD_SLOTS:    'load.slots',
  LOAD_CAPACITY: 'load.capacity',  // number — nombre de places d'équipement max

  // Magie : PM (jauge parallèle au Stress) + répertoire de sorts.
  PM_VALUE: 'magic.pm.value',
  PM_MAX:   'magic.pm.max',

  // Attribut utilisé pour les jets de sort (choisi une fois, cf. Partie 1 §Attribut de lancer de sort)
  SPELLCAST_TRAIT: 'magic.spellcastTrait',

  // Répertoire de sorts suivis par miniDH.
  // Array<{ nom: string, itemId: string|null, coutPM: number, difficulte: number, perdu: boolean }>
  // itemId relie l'entrée à une carte de domaine (Item) de l'acteur, pour
  // que le hook de jet de dualité sache quel sort a été lancé.
  SPELLS: 'magic.spells',

  // Progression miniDH (XP/paliers, parallèle au système DH natif)
  XP:    'progression.xp',
  LEVEL: 'progression.level',
  TIER:  'progression.tier',

  // Améliorations (free-pick, 2 choix/niveau, slots limitant la répétition)
  IMPROVEMENTS: 'improvements',   // Array<{ id: string, prises: number }>
};

export function getFlag(actor, key) {
  return actor.getFlag(MODULE_ID, key);
}

export function setFlag(actor, key, value) {
  return actor.setFlag(MODULE_ID, key, value);
}

export function unsetFlag(actor, key) {
  return actor.unsetFlag(MODULE_ID, key);
}
