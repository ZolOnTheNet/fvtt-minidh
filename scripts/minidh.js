import { MODULE_ID } from './constants.js';
import { registerSettings } from './settings.js';
import { setupTraitRelabel } from './traits.js';
import { injectSheet } from './sheet-inject.js';

Hooks.once('init', () => {
  console.log(`${MODULE_ID} | Initialisation`);
  registerSettings();
});

Hooks.once('ready', () => {
  console.log(`${MODULE_ID} | Prêt`);
  setupTraitRelabel();
});

// Injection défensive : re-injecte à chaque rendu de feuille personnage
Hooks.on('renderActorSheet', (app, html, _data) => {
  if (app.document?.type !== 'character') return;
  injectSheet(app, html, _data);
});
