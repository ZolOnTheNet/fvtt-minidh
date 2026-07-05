import { MODULE_ID, CONTRECOUP_TABLE } from './constants.js';
import { FLAGS } from './flags.js';

// Accroche la logique de magie miniDH sur les jets de dualité du système.
// preRollDuality : gate le jet (sort déjà perdu -> annule) et paie le coût PM.
// postRollDuality : détecte perte de sort (Échec Peur) et fumble (dé Espoir = 1).
export function initSpellcasting() {
  Hooks.on(`${game.system.id}.preRollDuality`, onPreRollDuality);
  Hooks.on(`${game.system.id}.postRollDuality`, onPostRollDuality);
}

function findTrackedSpell(actor, itemId) {
  if (!actor || !itemId) return { spells: null, index: -1 };
  const spells = actor.getFlag(MODULE_ID, FLAGS.SPELLS) ?? [];
  const index = spells.findIndex(s => s.itemId === itemId);
  return { spells, index };
}

function onPreRollDuality(config, _message) {
  const actor = config.data?.parent;
  const itemId = config.source?.item;
  const { spells, index } = findTrackedSpell(actor, itemId);
  if (index === -1) return true;

  const spell = spells[index];
  if (spell.perdu) {
    ui.notifications.warn(game.i18n.format('MINIDH.Magic.CannotCastLost', { nom: spell.nom }));
    return false;
  }

  // Paiement du coût PM, différé jusqu'à évaluation du jet (fire-and-forget :
  // le hook pre est synchrone, la dépense PM est asynchrone et sans incidence
  // sur le déroulé du jet lui-même).
  spendPM(actor, spell.coutPM ?? 0);
  return true;
}

async function onPostRollDuality(config, _message) {
  const actor = config.data?.parent;
  const itemId = config.source?.item;
  const { spells, index } = findTrackedSpell(actor, itemId);
  if (index === -1) return;

  const hopeValue = config.roll?.hope?.value;
  const duality = config.roll?.result?.duality;
  const isFumble = hopeValue === 1;
  const isFearFail = duality === -1;
  if (!isFumble && !isFearFail) return;

  const updated = foundry.utils.duplicate(spells);
  updated[index].perdu = true;
  await actor.setFlag(MODULE_ID, FLAGS.SPELLS, updated);

  const flavor = isFumble
    ? game.i18n.format('MINIDH.Magic.FumbleFlavor', { nom: updated[index].nom })
    : game.i18n.format('MINIDH.Magic.LostFlavor', { nom: updated[index].nom });
  await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }), content: `<p>${flavor}</p>` });

  if (isFumble) {
    await rollContrecoup(actor);
  }
}

export async function rollContrecoup(actor) {
  const roll = await new Roll('1d100').evaluate();
  const result = roll.total === 100 ? 0 : roll.total;
  const entry = CONTRECOUP_TABLE.find(e => result >= e.min && result <= e.max);
  await roll.toMessage({
    flavor: `<b>${game.i18n.localize('MINIDH.Magic.Contrecoup')}</b> — ${entry?.text ?? '—'}`,
    speaker: ChatMessage.getSpeaker({ actor }),
  });
}

// Dépense des PM ; si insuffisants, le reliquat tape dans le Stress (overflow).
export async function spendPM(actor, cout) {
  if (!cout) return;
  const pm = actor.getFlag(MODULE_ID, FLAGS.PM_VALUE) ?? 0;
  const depensePM = Math.min(pm, cout);
  const overflow = cout - depensePM;

  await actor.setFlag(MODULE_ID, FLAGS.PM_VALUE, pm - depensePM);
  if (overflow > 0) {
    const stress = actor.system.resources?.stress?.value ?? 0;
    const stressMax = actor.system.resources?.stress?.max ?? stress;
    await actor.update({ 'system.resources.stress.value': Math.min(stress + overflow, stressMax) });
  }
}

export async function gainPM(actor, montant) {
  const pm = actor.getFlag(MODULE_ID, FLAGS.PM_VALUE) ?? 0;
  const max = actor.getFlag(MODULE_ID, FLAGS.PM_MAX) ?? 0;
  await actor.setFlag(MODULE_ID, FLAGS.PM_VALUE, Math.min(pm + montant, max));
}

function getTier(actor) {
  return actor.system?.tier ?? 1;
}

// Acte "Sorts" (repos court) : 1d4+Palier, récupère en priorité des sorts
// perdus (1 point = 1 sort), le reliquat va en PM, ou efface du Stress si
// les PM sont déjà au maximum.
export async function actSpellsShortRest(actor) {
  const roll = await new Roll(`1d4 + ${getTier(actor)}`).evaluate();
  let reste = roll.total;

  const spells = foundry.utils.duplicate(actor.getFlag(MODULE_ID, FLAGS.SPELLS) ?? []);
  for (const spell of spells) {
    if (reste <= 0) break;
    if (spell.perdu) {
      spell.perdu = false;
      reste -= 1;
    }
  }
  await actor.setFlag(MODULE_ID, FLAGS.SPELLS, spells);

  const pm = actor.getFlag(MODULE_ID, FLAGS.PM_VALUE) ?? 0;
  const pmMax = actor.getFlag(MODULE_ID, FLAGS.PM_MAX) ?? 0;
  const versPM = Math.min(reste, pmMax - pm);
  await actor.setFlag(MODULE_ID, FLAGS.PM_VALUE, pm + versPM);
  reste -= versPM;

  if (reste > 0) {
    const stress = actor.system.resources?.stress?.value ?? 0;
    await actor.update({ 'system.resources.stress.value': Math.max(stress - reste, 0) });
  }

  await roll.toMessage({
    flavor: game.i18n.localize('MINIDH.Magic.Rest.ActeSorts'),
    speaker: ChatMessage.getSpeaker({ actor }),
  });
}

// Acte "Magie" (repos court) : 1d4+Palier PM directement.
export async function actMagicShortRest(actor) {
  const roll = await new Roll(`1d4 + ${getTier(actor)}`).evaluate();
  await gainPM(actor, roll.total);
  await roll.toMessage({
    flavor: game.i18n.localize('MINIDH.Magic.Rest.ActeMagie'),
    speaker: ChatMessage.getSpeaker({ actor }),
  });
}

// Repos long (partie magie) : tous les sorts et tous les PM récupérés.
export async function longRestMagic(actor) {
  const spells = (actor.getFlag(MODULE_ID, FLAGS.SPELLS) ?? []).map(s => ({ ...s, perdu: false }));
  await actor.setFlag(MODULE_ID, FLAGS.SPELLS, spells);
  const pmMax = actor.getFlag(MODULE_ID, FLAGS.PM_MAX) ?? 0;
  await actor.setFlag(MODULE_ID, FLAGS.PM_VALUE, pmMax);
}

// Récupération de PM spontanée : dépense 1 Stress -> récupère 1d4 PM.
export async function spontaneousPMRecovery(actor) {
  const stress = actor.system.resources?.stress?.value ?? 0;
  if (stress <= 0) {
    ui.notifications.warn(game.i18n.localize('MINIDH.Magic.NoStressToSpend'));
    return;
  }
  await actor.update({ 'system.resources.stress.value': stress - 1 });
  const roll = await new Roll('1d4').evaluate();
  await gainPM(actor, roll.total);
  await roll.toMessage({
    flavor: game.i18n.localize('MINIDH.Magic.SpontaneousRecovery'),
    speaker: ChatMessage.getSpeaker({ actor }),
  });
}

// Récupération active d'un sort perdu : dépense le coût PM (ou Stress si
// insuffisant) + jet d'attribut de magie vs Difficulté. Avantage (+1d6) hors
// combat et hors pression.
export async function activeRecovery(actor, spellIndex, { difficulty = 12, combat = false, avantage = false } = {}) {
  const spells = foundry.utils.duplicate(actor.getFlag(MODULE_ID, FLAGS.SPELLS) ?? []);
  const spell = spells[spellIndex];
  if (!spell || !spell.perdu) return;

  await spendPM(actor, spell.coutPM ?? 0);

  const traitSlot = actor.getFlag(MODULE_ID, FLAGS.SPELLCAST_TRAIT);
  const traitMod = traitSlot ? (actor.system.traits?.[traitSlot]?.value ?? 0) : 0;
  const formula = `1d12 + 1d12${avantage && !combat ? ' + 1d6' : ''} + ${traitMod}`;
  const roll = await new Roll(formula).evaluate();
  const succes = roll.total >= difficulty;

  if (succes) {
    spell.perdu = false;
    await actor.setFlag(MODULE_ID, FLAGS.SPELLS, spells);
  }

  await roll.toMessage({
    flavor: game.i18n.format(succes ? 'MINIDH.Magic.ActiveRecoverySuccess' : 'MINIDH.Magic.ActiveRecoveryFailure', { nom: spell.nom, difficulty }),
    speaker: ChatMessage.getSpeaker({ actor }),
  });
}
