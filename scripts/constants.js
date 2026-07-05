// Identifiant Foundry du module. Utilisé comme namespace pour les flags,
// settings et chemins de templates.
// Pour renommer le module : changer cette valeur + "id" dans module.json
// + renommer le dossier sur disque. Les trois doivent être identiques.
export const MODULE_ID   = 'fvtt-minidh';
export const MODULE_PATH = `modules/${MODULE_ID}`;

// Progression des dés de LOAD : chaque cran fait descendre vers l'entrée
// suivante ; après le d4, la ressource est épuisée (null).
export const LOAD_DIE_STEPS = [20, 12, 10, 8, 6, 4];

// Table de contre-coup arcanique (d100). Source : brouillon de règles
// miniDH_magie_regles_draft.md §8. Un jet de 100 correspond à l'entrée "00".
// Le texte est posté en chat pour que le MJ narre la conséquence ; aucune
// automatisation mécanique fine n'est appliquée (avantages, dégâts, etc.
// restent à la discrétion du MJ).
export const CONTRECOUP_TABLE = [
  { min: 1,  max: 3,  text: 'Harmonie inattendue : avantage (+1d6) au prochain jet de sort, ce sort coûte 1 PM de moins la prochaine fois.' },
  { min: 4,  max: 5,  text: 'Contact draconique : un dragon a perçu l\'accident — le MJ note l\'espèce et sa réaction future.' },
  { min: 6,  max: 7,  text: 'Regard divin bienveillant : une divinité a remarqué favorablement — avantage narratif au choix du MJ.' },
  { min: 8,  max: 9,  text: 'Regard divin sévère : une divinité est mécontente — conséquence narrative à venir.' },
  { min: 10, max: 10, text: 'Contact indéfini : quelque chose d\'immense a perçu l\'accident. Nature et moment : le MJ décide.' },

  { min: 11, max: 11, text: 'Sort alcoolisé : effets d\'ivresse sur le lanceur 1d4 rounds (désavantage −1d6 à tous les jets).' },
  { min: 12, max: 14, text: 'Explosion visuelle : lumières et fumée colorée — le groupe est immédiatement repéré.' },
  { min: 15, max: 17, text: 'Odeur : soufre, fleurs ou poisson (au choix du joueur), persiste 1d6 rounds.' },
  { min: 18, max: 19, text: 'Son fantôme : musique, cri ou cloche — attire l\'attention à portée Lointaine.' },

  { min: 20, max: 20, text: 'Bulle de magie : tu agis en dernier dans le prochain round.' },
  { min: 21, max: 21, text: 'Fleur de magie : tu récupères 1d3 PM, mais aucun sort ce round.' },
  { min: 22, max: 22, text: 'Décalage temporel : tu "glisses" 1d3 rounds — intouchable mais inactif.' },
  { min: 23, max: 23, text: 'Fleur d\'oubli : ce sort reste perdu 1d4 rounds supplémentaires.' },
  { min: 24, max: 24, text: 'Héraut de la Magie : tes alliés ont avantage (+1d6) à leur prochain jet chacun.' },
  { min: 25, max: 25, text: 'Messager de la Magie : le prochain sort lancé coûte la moitié des PM.' },
  { min: 26, max: 26, text: 'Bouffon de la Magie : le sort prend une forme absurde mais fonctionne — le MJ décide comment.' },
  { min: 27, max: 27, text: 'Tourbillon arcanique : +1d6 PM dépensés, un sort aléatoire de ta liste se déclenche.' },
  { min: 28, max: 28, text: 'Attrape-sort : le sort devient visible — couleurs vives, fumée, son. Vous êtes repérés.' },
  { min: 29, max: 29, text: 'Tête de dragon : exception — le sort n\'est PAS perdu, il revient immédiatement disponible.' },
  { min: 30, max: 30, text: 'Écho : le sort se déclenche en retard au début du prochain round, même cible.' },

  { min: 31, max: 40, text: 'Invocation — présence faible (neutre) : une horde de sbires ou 1d4 créatures standards surgit à portée Proche. Ni agressive ni hostile par défaut.' },
  { min: 41, max: 50, text: 'Invocation — présence puissante (neutre) : un solo, un cogneur ou un meneur entouré de sbires surgit, impressionnant mais pas immédiatement agressif.' },

  { min: 51, max: 51, text: 'Pastis arcanique ! La cible subit des effets d\'ivresse 1d4 rounds (désavantage −1d6 à tous ses jets).' },
  { min: 52, max: 53, text: 'Sort à moitié parti : demi-effets — dégâts, durée et portée ÷2.' },
  { min: 54, max: 55, text: 'Sort inversé : l\'effet est le contraire (soin↔dégâts, lumière↔ombre…).' },
  { min: 56, max: 57, text: 'Amplification incontrôlée : effets ×2, mais zone étendue à Proche — alliés inclus.' },
  { min: 58, max: 58, text: 'Cible aléatoire : le sort part sur une créature visible tirée au hasard.' },
  { min: 59, max: 59, text: 'Écho violent : le sort se déclenche à nouveau 1 round plus tard, même cible.' },
  { min: 60, max: 60, text: 'Retour de flamme : tu subis Palier × 1d4 dégâts.' },

  { min: 61, max: 65, text: 'Invocation infernale : un démon ou une créature du mal surgit (puissance = Palier), agressif.' },
  { min: 66, max: 66, text: 'Critique démonique ! Réussite critique sur tout sort lié au mal/mort/ombre ce round.' },
  { min: 67, max: 68, text: 'Présence infernale : entité invisible mais présente — effets subtils, le MJ décide quand et comment.' },
  { min: 69, max: 69, text: 'Sort amoureux : la créature la plus proche est charmée par le lanceur 1d4 rounds.' },
  { min: 70, max: 70, text: 'Invocation majeure : comme 61–65 mais Palier +1.' },

  { min: 71, max: 76, text: 'Invocation céleste : un ange ou un esprit gardien surgit (puissance = Palier), défensif et favorable.' },
  { min: 77, max: 77, text: 'Critique céleste ! Réussite critique sur tout sort de soin/lumière/nature ce round.' },
  { min: 78, max: 79, text: 'Présence bienveillante : chaque PJ visible récupère 1 point de Blessure ou réduit 1 Stress (selon le thème du sort).' },
  { min: 80, max: 80, text: 'Guide familier : l\'esprit protecteur du lanceur apparaît brièvement — le MJ décide de l\'aide concrète.' },

  { min: 81, max: 85, text: 'Sort aléatoire du répertoire, sur la cible originale (répertoire vide ou sort tiré = sort perdu → rien, PM perdu uniquement).' },
  { min: 86, max: 88, text: 'Sort aléatoire du répertoire, sur le lanceur lui-même.' },
  { min: 89, max: 90, text: 'Sort aléatoire du répertoire, sur un allié aléatoire à portée.' },

  { min: 91, max: 99, text: 'Comme la plage 20–30 (Entités de la Magie), mais durée ou intensité ×2.' },

  { min: 0,  max: 0,  text: 'Oubli profond : ce sort est perdu durablement. 1d6 : 1-2 quelques jours, 3-4 quelques semaines, 5-6 quelques mois. Un jet d\'Instinct vs Difficulté 15 réduit d\'un échelon.' },
];
