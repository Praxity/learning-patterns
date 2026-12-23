import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readMeta } from './pattern-meta.mjs';

const root = new URL('../', import.meta.url);

export const KEYS = {
  button: 'Tab to it, then Enter or Space.',
  radio: 'Tab to the group. Space chooses the focused option and the arrow keys move between options.',
  slider: 'Tab to it. The arrow keys move it one step. Home and End move it to either end.'
};

export const EVENTS = {
  answered: 'The learner checked an answer. item names the question, response is the option id or range, correct is true, false, or null when nothing marks it, as with a rating. Changing a rating is another answer. try counts from 1 since the learner last started over, and help is the number of hints opened before this answer. A right answer with help above 0 does not show what the learner can do alone.',
  helped: 'The learner opened help. help is "hint" or "worked", the worked answer, and number is its place in the order.',
  finished: 'The learner reached the end. It does not mean the answers were right.',
  'started-over': 'The learner cleared the activity. Later events belong to a new attempt.'
};

export async function described() {
  return (await readdir(new URL('patterns/', root))).filter(name => existsSync(new URL(`patterns/${name}/interaction.json`, root)));
}

/** @param {string} path */
const json = async path => JSON.parse(await readFile(new URL(path, root), 'utf8'));

/** @param {string} readme @param {string} heading */
function section(readme, heading) {
  const body = readme.split(`\n## ${heading}\n`)[1]?.split('\n## ')[0].trim();
  if (!body) throw new Error(`README.md needs a "${heading}" section`);
  return body;
}

/** @param {string} name @param {'en' | 'fr'} lang */
export async function describe(name, lang) {
  const folder = `patterns/${name}/`;
  const { strings } = await import(new URL(`${folder}strings.js`, root).href);
  const words = strings[lang];
  const readme = await readFile(new URL(`${folder}README.md`, root), 'utf8');
  const meta = readMeta(name, readme);
  const interaction = await json(`${folder}interaction.json`);
  const say = (/** @type {string} */ key) => {
    if (typeof words[key] !== 'string') throw new Error(`${name}: no string "${key}"`);
    return words[key];
  };
  const states = Object.fromEntries(Object.entries(interaction.states).map(([id, state]) => [id, {
    means: state.means,
    actions: Object.fromEntries(Object.entries(state.actions).map(([action, { control, outcomes }]) => [action, {
      control: { role: control.role, name: control.options ? `the text of each entry in ${control.options}` : control.name.map(say) },
      keys: KEYS[control.role],
      outcomes: outcomes.map(({ shows = [], records = [], ...outcome }) => ({ ...outcome, shows: shows.map(say), records }))
    }]))
  }]));
  return {
    pattern: name, lang, title: meta.title[lang], summary: meta.summary,
    write: { before: section(readme, 'Before you use it'), fields: section(readme, 'Content fields'), schema: await json(`${folder}content.schema.json`), example: await json(`${folder}examples/${lang}.json`) },
    operate: { start: interaction.start, states },
    events: EVENTS
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [name, lang] = process.argv.slice(2);
  if (!(await described()).includes(name) || (lang !== 'en' && lang !== 'fr')) {
    console.error(`usage: node ${fileURLToPath(import.meta.url)} <${(await described()).join('|')}> <en|fr>`);
    process.exit(2);
  }
  console.log(JSON.stringify(await describe(name, lang), null, 2));
}
