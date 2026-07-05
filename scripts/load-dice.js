import { MODULE_ID, LOAD_DIE_STEPS } from './constants.js';
import { FLAGS } from './flags.js';

// Descend le dé d'un cran (20->12->10->8->6->4->null = épuisé).
function degradeDie(faces) {
  const idx = LOAD_DIE_STEPS.indexOf(faces);
  if (idx === -1 || idx === LOAD_DIE_STEPS.length - 1) return null;
  return LOAD_DIE_STEPS[idx + 1];
}

export async function addLoadSlot(actor, nom, faces, double = false) {
  const slots = foundry.utils.duplicate(actor.getFlag(MODULE_ID, FLAGS.LOAD_SLOTS) ?? []);
  slots.push({ nom, dice: double ? [faces, faces] : [faces] });
  await actor.setFlag(MODULE_ID, FLAGS.LOAD_SLOTS, slots);
}

export async function removeLoadSlot(actor, slotIndex) {
  const slots = foundry.utils.duplicate(actor.getFlag(MODULE_ID, FLAGS.LOAD_SLOTS) ?? []);
  slots.splice(slotIndex, 1);
  await actor.setFlag(MODULE_ID, FLAGS.LOAD_SLOTS, slots);
}

// Lance le dé actif d'un slot LOAD ; le fait descendre d'un cran (ou passe
// au dé suivant pour une ressource à double dé) si le résultat est <= seuil.
export async function rollLoadDie(actor, slotIndex) {
  const slots = foundry.utils.duplicate(actor.getFlag(MODULE_ID, FLAGS.LOAD_SLOTS) ?? []);
  const slot = slots[slotIndex];
  if (!slot || !slot.dice?.length) return;

  const faces = slot.dice[0];
  const roll = await new Roll(`1d${faces}`).evaluate();
  const threshold = game.settings.get(MODULE_ID, 'loadDiceThreshold');
  const degraded = roll.total <= threshold;

  if (degraded) {
    const next = degradeDie(faces);
    if (next === null) {
      slot.dice.shift();
    } else {
      slot.dice[0] = next;
    }
  }

  slots[slotIndex] = slot;
  await actor.setFlag(MODULE_ID, FLAGS.LOAD_SLOTS, slots);

  const stateLabel = slot.dice.length
    ? game.i18n.format('MINIDH.Load.DiceNowAt', { faces: slot.dice[0] })
    : game.i18n.localize('MINIDH.Load.Empty');
  await roll.toMessage({
    flavor: `${game.i18n.format('MINIDH.Load.RollFlavor', { nom: slot.nom })}${degraded ? ` — ${stateLabel}` : ''}`,
    speaker: ChatMessage.getSpeaker({ actor }),
  });
}
