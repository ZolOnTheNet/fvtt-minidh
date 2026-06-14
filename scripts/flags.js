import { MODULE_ID } from './constants.js';

// Namespace des flags miniDH : actor.getFlag(MODULE_ID, FLAGS.xxx)
export const FLAGS = {
  // Système LOAD (inventaire à slots façon Shadowdark)
  LOAD_SLOTS:    'load.slots',     // Array<{ nom: string, des: string, qte: number }>
  LOAD_CAPACITY: 'load.capacity',  // number — nombre de slots max

  // Magie à perte de sort (jet d'incantation raté -> sort épuisé)
  SPELLS_AVAILABLE: 'magic.available', // Array<string>
  SPELLS_SPENT:     'magic.spent',     // Array<string>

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
