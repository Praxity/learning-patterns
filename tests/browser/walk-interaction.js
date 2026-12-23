import { expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const PRESS = { button: ['Enter'], radio: ['Space'], slider: ['ArrowRight', 'ArrowLeft', 'Home', 'End'] };
const load = async path => JSON.parse(await readFile(new URL(`../../patterns/${path}`, import.meta.url), 'utf8'));

const pattern = (template, whole) => {
  const body = template.trim().split(/\{\w+\}/).map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')).join('[\\s\\S]+?');
  return new RegExp(whole ? `^${body}$` : body);
};

function dice(seed) {
  return size => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return Math.floor(seed / 2147483648 * size);
  };
}

export async function interactionWalker(page, name, lang) {
  const { start, states } = await load(`${name}/interaction.json`);
  const { strings } = await import(`../../patterns/${name}/strings.js`);
  const content = await load(`${name}/examples/${lang}.json`);
  const words = strings[lang];
  const root = page.locator(`[data-lp-pattern="${name}"]`);

  async function usable(locator) {
    const found = [];
    for (const one of await locator.all()) {
      if (await one.evaluate(node => !node.matches(':disabled') && node.getClientRects().length > 0)) found.push(one);
    }
    return found;
  }
  function controls({ control }) {
    const names = control.options
      ? control.options.split('.').reduce((value, key) => value[key], content).map(option => option.text)
      : control.name.map(key => words[key]);
    return names.map(text => root.getByRole(control.role, { name: pattern(text, true) }));
  }
  const available = async action => (await Promise.all(controls(action).map(usable))).flat();
  const shows = async key => (await root.getByText(pattern(words[key], false)).all()).reduce(async (seen, one) => await seen || await one.isVisible(), false);

  async function isIn(id) {
    const counts = await Promise.all(Object.values(states[id].actions).map(async action => (await available(action)).length));
    const all = await usable(root.locator('button, input, select, textarea, a[href], [role="slider"]'));
    return counts.every(Boolean) && counts.reduce((sum, count) => sum + count, 0) === all.length;
  }
  async function stateNow() {
    const found = [];
    for (const id of Object.keys(states)) if (await isIn(id)) found.push(id);
    return found;
  }
  const fits = (records = [], events) =>
    events.every(event => records.some(record => Object.entries(record).every(([key, value]) => event[key] === value)))
    && records.every(record => events.some(event => event.type === record.type));

  async function walk({ seed = 7, limit = 150 } = {}) {
    const roll = dice(seed), missing = new Set();
    for (const [id, { actions }] of Object.entries(states)) for (const [action, { outcomes }] of Object.entries(actions)) for (const { when } of outcomes) missing.add(`${id}, ${action}: ${when}`);
    const counted = new Map();
    let state = start;
    expect(await stateNow(), 'start state').toEqual([start]);
    for (let step = 0; step < limit && missing.size; step++) {
      const [action, spec] = Object.entries(states[state].actions)[roll(Object.keys(states[state].actions).length)];
      const choices = await available(spec);
      const control = choices[roll(choices.length)];
      const before = await page.evaluate(() => window.lpEvents.length);
      await control.focus();
      await page.keyboard.press(PRESS[spec.control.role][roll(PRESS[spec.control.role].length)]);
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))));
      const events = await page.evaluate(from => window.lpEvents.slice(from), before);
      const now = await stateNow();
      const matched = [];
      for (const outcome of spec.outcomes) {
        const seen = await Promise.all((outcome.shows ?? []).map(shows));
        if (now.includes(outcome.to) && fits(outcome.records, events) && seen.every(Boolean)) matched.push(outcome);
      }
      expect(matched.length, `"${action}" in "${state}" led to ${JSON.stringify({ states: now, events })}, which the description does not list`).toBeGreaterThan(0);
      for (const event of events) {
        if (event.type === 'started-over') { counted.clear(); continue; }
        if (event.type === 'finished') continue;
        const count = counted.get(event.item) ?? { tries: 0, hints: 0 };
        if (event.type === 'helped') { if (event.help === 'hint') count.hints++; }
        else expect({ try: event.try, help: event.help }, `tries and hints for "${event.item}"`).toEqual({ try: ++count.tries, help: count.hints });
        counted.set(event.item, count);
      }
      if (matched.length === 1) missing.delete(`${state}, ${action}: ${matched[0].when}`);
      state = matched[0].to;
    }
    expect([...missing], 'outcomes the description lists but the page never gave').toEqual([]);
  }
  return { states, stateNow, walk };
}
