import { FLAGS } from './flags.js';
import { MODULE_ID, MODULE_PATH } from './constants.js';
import { addLoadSlot, removeLoadSlot, rollLoadDie } from './load-dice.js';
import { activeRecovery, actMagicShortRest, actSpellsShortRest, longRestMagic, spontaneousPMRecovery } from './magic.js';

// Point d'entrée principal : appelé à chaque rendu de la feuille personnage
// (voir minidh.js — accroché sur deux noms de hook par prudence).
// L'injection est défensive : on vérifie la présence de l'ancre avant
// d'insérer, et on retire toute injection précédente avant de réinsérer
// (idempotent), au cas où plusieurs hooks se déclencheraient pour un même rendu.
export async function injectSheet(app, html, _data) {
  const $html = html?.jquery ? html : $(html);
  await _injectLoadSection(app, $html);
  await _injectMagicSection(app, $html);
}

// --- Section LOAD -------------------------------------------------------

async function _injectLoadSection(app, html) {
  // Ancrage : onglet inventaire de la feuille Foundryborne (tabs.inventory.id).
  const anchor = html.find('[data-tab="inventory"]').first();
  if (!anchor.length) return;
  anchor.find('.minidh-load').remove();

  const actor = app.document;
  const loadData = {
    slots:    actor.getFlag(MODULE_ID, FLAGS.LOAD_SLOTS)    ?? [],
    capacity: actor.getFlag(MODULE_ID, FLAGS.LOAD_CAPACITY) ?? (actor.system.traits?.strength?.value ?? 0) + 10,
  };

  const rendered = await foundry.applications.handlebars.renderTemplate(
    `${MODULE_PATH}/templates/partials/load-section.hbs`,
    loadData,
  );

  anchor.append(rendered);
  _activateLoadListeners(anchor, actor);
}

function _activateLoadListeners(anchor, actor) {
  anchor.find('.minidh-load-roll').on('click', async ev => {
    const index = Number(ev.currentTarget.dataset.slotIndex);
    await rollLoadDie(actor, index);
  });

  anchor.find('.minidh-load-remove').on('click', async ev => {
    const index = Number(ev.currentTarget.dataset.slotIndex);
    await removeLoadSlot(actor, index);
  });

  anchor.find('.minidh-load-add').on('submit', async ev => {
    ev.preventDefault();
    const form = ev.currentTarget;
    const nom = form.nom.value.trim();
    const faces = Number(form.faces.value);
    const double = form.double.checked;
    if (!nom) return;
    await addLoadSlot(actor, nom, faces, double);
    form.reset();
  });
}

// --- Section Magie ------------------------------------------------------

async function _injectMagicSection(app, html) {
  // Ancrage : onglet Loadout (cartes de domaine = les "sorts" en Daggerheart).
  // Note : il n'existe pas d'onglet "abilities"/"spells" dans la feuille DH.
  const anchor = html.find('[data-tab="loadout"]').first();
  if (!anchor.length) return;
  anchor.find('.minidh-magic').remove();

  const actor = app.document;
  const magicData = {
    pm: {
      value: actor.getFlag(MODULE_ID, FLAGS.PM_VALUE) ?? 0,
      max:   actor.getFlag(MODULE_ID, FLAGS.PM_MAX)   ?? 0,
    },
    spells: actor.getFlag(MODULE_ID, FLAGS.SPELLS) ?? [],
    loadoutItems: (actor.system.domainCards?.loadout ?? []).map(item => ({ id: item.id, name: item.name })),
  };

  const rendered = await foundry.applications.handlebars.renderTemplate(
    `${MODULE_PATH}/templates/partials/magic-section.hbs`,
    magicData,
  );

  anchor.append(rendered);
  _activateMagicListeners(anchor, actor);
}

function _activateMagicListeners(anchor, actor) {
  anchor.find('.minidh-pm-value').on('change', async ev => {
    await actor.setFlag(MODULE_ID, FLAGS.PM_VALUE, Number(ev.currentTarget.value) || 0);
  });

  anchor.find('.minidh-pm-max').on('change', async ev => {
    await actor.setFlag(MODULE_ID, FLAGS.PM_MAX, Number(ev.currentTarget.value) || 0);
  });

  anchor.find('.minidh-pm-spontaneous').on('click', async () => {
    await spontaneousPMRecovery(actor);
  });

  anchor.find('.minidh-spell-remove').on('click', async ev => {
    const index = Number(ev.currentTarget.dataset.spellIndex);
    const spells = foundry.utils.duplicate(actor.getFlag(MODULE_ID, FLAGS.SPELLS) ?? []);
    spells.splice(index, 1);
    await actor.setFlag(MODULE_ID, FLAGS.SPELLS, spells);
  });

  anchor.find('.minidh-spell-add').on('submit', async ev => {
    ev.preventDefault();
    const form = ev.currentTarget;
    const nom = form.nom.value.trim();
    if (!nom) return;
    const spells = foundry.utils.duplicate(actor.getFlag(MODULE_ID, FLAGS.SPELLS) ?? []);
    spells.push({
      nom,
      coutPM: Number(form.coutPM.value) || 0,
      difficulte: Number(form.difficulte.value) || 12,
      itemId: form.itemId.value || null,
      perdu: false,
    });
    await actor.setFlag(MODULE_ID, FLAGS.SPELLS, spells);
    form.reset();
  });

  anchor.find('.minidh-spell-recover').on('click', async ev => {
    const index = Number(ev.currentTarget.dataset.spellIndex);
    const spells = actor.getFlag(MODULE_ID, FLAGS.SPELLS) ?? [];
    const spell = spells[index];
    if (!spell) return;
    const options = await _promptRecoveryOptions();
    if (!options) return;
    await activeRecovery(actor, index, { difficulty: spell.difficulte ?? 12, ...options });
  });

  anchor.find('.minidh-rest-spells').on('click', async () => {
    await actSpellsShortRest(actor);
  });

  anchor.find('.minidh-rest-magic').on('click', async () => {
    await actMagicShortRest(actor);
  });

  anchor.find('.minidh-rest-long').on('click', async () => {
    await longRestMagic(actor);
  });
}

// Petite boîte de dialogue : la récupération active change de coût/bonus
// selon qu'on est en combat (perd l'action) ou hors combat sous faible
// pression (jet avec Avantage +1d6).
async function _promptRecoveryOptions() {
  const choice = await foundry.applications.api.DialogV2.wait({
    window: { title: game.i18n.localize('MINIDH.Magic.RecoverActive') },
    content: `<p>${game.i18n.localize('MINIDH.Magic.RecoverActivePrompt')}</p>`,
    buttons: [
      { action: 'combat', label: game.i18n.localize('MINIDH.Magic.RecoverActiveCombat') },
      { action: 'horsCombat', label: game.i18n.localize('MINIDH.Magic.RecoverActiveOutOfCombat') },
    ],
    rejectClose: false,
  });

  if (choice === 'combat') return { combat: true, avantage: false };
  if (choice === 'horsCombat') return { combat: false, avantage: true };
  return null;
}
