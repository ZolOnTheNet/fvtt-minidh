// Relabelling des traits via CONFIG.DH selon le jeu de traits configuré.
// Option A : labels DH natifs (aucune modification).
// Option B : on écrase les labels dans CONFIG.DH.ACTOR.abilities pour que
//            la feuille Foundryborne affiche les noms D&D/SD à la place.
//
// Le moteur lit les traits par leur CLÉ (slot), jamais par leur sémantique ;
// cette substitution est donc purement cosmétique et sans effet sur les jets.

import { MODULE_ID } from './constants.js';

const SLOT_KEYS = ['agility', 'strength', 'finesse', 'instinct', 'presence', 'knowledge'];

export function setupTraitRelabel() {
  const traitSet = game.settings.get(MODULE_ID, 'traitSet');
  if (traitSet !== 'B') return;

  for (const slot of SLOT_KEYS) {
    const target = CONFIG.DH?.ACTOR?.abilities?.[slot];
    if (!target) {
      console.warn(`miniDH | Trait slot introuvable dans CONFIG.DH : ${slot}`);
      continue;
    }
    // On écrase .label avec la clé i18n miniDH ; Foundryborne appellera
    // game.i18n.localize() dessus au prochain rendu.
    target.label = `MINIDH.Traits.B.${slot}`;
  }
}

// Retourne le label localisé d'un slot selon le jeu de traits actif.
export function getTraitLabel(slot) {
  const traitSet = game.settings.get(MODULE_ID, 'traitSet');
  return game.i18n.localize(`MINIDH.Traits.${traitSet}.${slot}`);
}
