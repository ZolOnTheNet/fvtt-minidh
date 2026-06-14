import { FLAGS } from './flags.js';
import { MODULE_ID, MODULE_PATH } from './constants.js';

// Point d'entrée principal : appelé à chaque renderActorSheet (personnage uniquement).
// L'injection est défensive : on vérifie la présence de l'ancre avant d'insérer.
export async function injectSheet(app, html, _data) {
  await _injectLoadSection(app, html);
  await _injectMagicSection(app, html);
}

// --- Section LOAD -------------------------------------------------------

async function _injectLoadSection(app, html) {
  // Point d'ancrage : onglet inventaire de la feuille Foundryborne.
  // À vérifier/ajuster selon la version installée du système.
  const anchor = html.find('[data-tab="inventory"], .character-inventory').first();
  if (!anchor.length) return;

  const actor = app.document;
  const loadData = {
    slots:    actor.getFlag(MODULE_ID, FLAGS.LOAD_SLOTS)    ?? [],
    capacity: actor.getFlag(MODULE_ID, FLAGS.LOAD_CAPACITY) ?? 10,
  };

  const rendered = await renderTemplate(
    `${MODULE_PATH}/templates/partials/load-section.hbs`,
    loadData,
  );

  anchor.append(rendered);
  _activateLoadListeners(html, actor);
}

function _activateLoadListeners(html, actor) {
  // Stubs — à implémenter quand les templates LOAD sont finalisés.
}

// --- Section Magie ------------------------------------------------------

async function _injectMagicSection(app, html) {
  // Point d'ancrage : onglet capacités/sorts de la feuille Foundryborne.
  const anchor = html.find('[data-tab="abilities"], [data-tab="spells"]').first();
  if (!anchor.length) return;

  const actor = app.document;
  const magicData = {
    available: actor.getFlag(MODULE_ID, FLAGS.SPELLS_AVAILABLE) ?? [],
    spent:     actor.getFlag(MODULE_ID, FLAGS.SPELLS_SPENT)     ?? [],
  };

  const rendered = await renderTemplate(
    `${MODULE_PATH}/templates/partials/magic-section.hbs`,
    magicData,
  );

  anchor.append(rendered);
  _activateMagicListeners(html, actor);
}

function _activateMagicListeners(html, actor) {
  // Stubs — hook sur résultat du jet de dualité à implémenter.
}
