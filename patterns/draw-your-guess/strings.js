export const strings = {
  en: {
    help: "Tap a month's column to set its point, or drag across the columns. With a keyboard, tab to a month and use the arrow keys.",
    guess: 'Your guess', check: 'Show the actual line', again: 'Start over', cleared: 'Cleared. Start again.',
    notSet: '{name}, not set', value: '{name}, {value} {unit}',
    compared: '{name}: your guess {guess}, actual {real} {unit}',
    farOff: 'Your guess was far off, most of all for {name}: you guessed {guess}, and the actual figure was {real} {unit}.',
    missing: 'Set a point for every month first. Still empty: {names}.', and: ' and ',
    answers: 'Show the actual values', point: 'Month', source: 'Source:'
  },
  fr: {
    help: "Touchez la colonne d’un mois pour placer son point, ou faites glisser le pointeur sur les colonnes. Au clavier, passez à un mois avec la touche Tab et utilisez les flèches.",
    guess: 'Votre estimation', check: 'Voir la courbe réelle', again: 'Recommencer', cleared: 'Estimations effacées. Recommencez.',
    notSet: '{name}, aucune estimation', value: '{name}, {value} {unit}',
    compared: '{name} : votre estimation {guess}, valeur réelle {real} {unit}',
    farOff: 'Votre estimation est loin de la réalité, surtout pour {name} : vous avez estimé {guess}, et la valeur réelle est de {real} {unit}.',
    missing: 'Placez un point pour chaque mois. Mois sans estimation : {names}.', and: ' et ',
    answers: 'Voir les valeurs réelles', point: 'Mois', source: 'Source :'
  }
};
/** @typedef {typeof strings.en} Strings */
