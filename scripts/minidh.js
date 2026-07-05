import { MODULE_ID } from './constants.js';
import { registerSettings } from './settings.js';
import { setupTraitRelabel } from './traits.js';
import { injectSheet } from './sheet-inject.js';
import { initSpellcasting } from './magic.js';

Hooks.once('init', () => {
  console.log(`${MODULE_ID} | Initialisation`);
  registerSettings();
});

Hooks.once('ready', () => {
  console.log(`${MODULE_ID} | Prêt`);
  setupTraitRelabel();
  initSpellcasting();
});

// Injection défensive : re-injecte à chaque rendu de feuille personnage.
// La feuille DH (v2.3.4) est une ApplicationV2 (CharacterSheet extends
// DHBaseActorSheet extends ActorSheetV2) : le hook générique "renderActorSheet"
// n'est pas garanti de se déclencher pour ce nom de classe précis. On
// s'accroche donc aussi sur "renderCharacterSheet" (nom de classe exact,
// déclenché à coup sûr) ; injectSheet() est idempotente (elle retire toute
// injection précédente avant d'insérer), donc un double déclenchement
// éventuel des deux hooks pour un même rendu ne duplique rien.
const onRenderCharacterSheet = (app, html, _data) => {
  if (app.document?.type !== 'character') return;
  injectSheet(app, html, _data);
};

Hooks.on('renderActorSheet', onRenderCharacterSheet);
Hooks.on('renderCharacterSheet', onRenderCharacterSheet);
