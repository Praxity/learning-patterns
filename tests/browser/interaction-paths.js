const ALWAYS = 'always';
const NONE_CHOSEN = 'no option is chosen';
const HINT = 'a hint is still closed';
const WRONG = 'the option is wrong and another wrong option is untried';

export const PATHS = {
  'hint-ladder': [
    ['check', NONE_CHOSEN],
    ['ask for help', HINT],
    ['ask for help', HINT],
    ['ask for help', 'every hint is open and no option has been checked'],
    ['choose', ALWAYS, 0],
    ['check', WRONG],
    ['ask for help', 'every hint is open and an option has been checked'],
    ['check', NONE_CHOSEN],
    ['choose', ALWAYS, 0],
    ['check', 'the option is wrong'],
    ['start over', ALWAYS],
    ['choose', ALWAYS, 2],
    ['check', 'the option is right'],
    ['choose', ALWAYS, 2],
    ['check', 'the option is right'],
    ['start over', ALWAYS],
    ['choose', ALWAYS, 0],
    ['check', WRONG],
    ['choose', ALWAYS, 0],
    ['check', WRONG],
    ['choose', ALWAYS, 1],
    ['check', 'the option is the last wrong one']
  ],
  'estimate-magnitude': [
    ['check', 'a range has not been set, even if its starting place is right'],
    ['set a range', ALWAYS, 0],
    ['set a range', ALWAYS, 1],
    ['check', 'a range has not been set, even if its starting place is right'],
    ['set a range', ALWAYS, 2],
    ['check', 'every range has been set'],
    ['start over', ALWAYS],
    ['check', 'a range has not been set, even if its starting place is right']
  ]
};
