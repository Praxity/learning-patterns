import { expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const PRESS = { button: 'Enter', radio: 'Space', slider: 'ArrowRight' };
const load = async path => JSON.parse(await readFile(new URL(`../../patterns/${path}`, import.meta.url), 'utf8'));

const pattern = (template, whole) => {
  const body = template.trim().split(/\{\w+\}/).map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')).join('[\\s\\S]+?');
  return new RegExp(whole ? `^${body}$` : body);
};

export async function interactionWalker(page, name, lang) {
  const { start, states } = await load(`${name}/interaction.json`);
  const { strings } = await import(`../../patterns/${name}/strings.js`);
  const content = await load(`${name}/examples/${lang}.json`);
  const words = strings[lang];
  const root = page.locator(`[data-lp-pattern="${name}"]`);

  async function usable(locator) {
    const can = await locator.evaluateAll(nodes => nodes.map(node => !node.matches(':disabled') && node.getClientRects().length > 0));
    return can.flatMap((yes, index) => yes ? [locator.nth(index)] : []);
  }
  function controls({ control }) {
    const names = control.options
      ? control.options.split('.').reduce((value, key) => value[key], content).map(option => option.text)
      : control.name.map(key => words[key]);
    return names.map(text => root.getByRole(control.role, { name: pattern(text, true) }));
  }
  const available = async action => (await Promise.all(controls(action).map(usable))).flat();
  const shown = async key => (await usable(root.getByText(pattern(words[key], false)))).length;
  const counts = async outcomes => Object.fromEntries(await Promise.all(outcomes.flatMap(({ shows = [] }) => shows).map(async key => [key, await shown(key)])));

  async function stateNow() {
    const all = (await usable(root.locator('button, input, select, textarea, a[href], [role="slider"]'))).length;
    const found = await Promise.all(Object.entries(states).map(async ([id, { actions }]) => {
      const each = await Promise.all(Object.values(actions).map(async action => (await available(action)).length));
      return each.every(Boolean) && each.reduce((sum, count) => sum + count, 0) === all ? id : null;
    }));
    return found.filter(Boolean);
  }
  const fits = (records = [], events) =>
    events.every(event => records.some(record => Object.entries(record).every(([key, value]) => event[key] === value)))
    && (records.length === 0) === (events.length === 0);

  async function walk(path) {
    const counted = new Map();
    const tally = item => counted.get(item) ?? counted.set(item, { tries: 0, hints: 0 }).get(item);
    let state = start;
    expect(await stateNow(), 'start state').toEqual([start]);
    for (const [action, when, nth = 0] of path) {
      const { control, outcomes } = states[state].actions[action];
      const outcome = outcomes.find(one => one.when === when);
      const before = await page.evaluate(() => window.lpEvents.length), visible = await counts([outcome]);
      await (await available({ control }))[nth].focus();
      await page.keyboard.press(PRESS[control.role]);
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))));
      const events = await page.evaluate(from => window.lpEvents.slice(from), before);
      const now = await stateNow(), visibleNow = await counts([outcome]);
      const shows = Object.fromEntries(Object.entries(visibleNow).map(([key, count]) => [key, count > (outcome.helps ? visible[key] : 0)]));
      expect(now.includes(outcome.to) && fits(outcome.records, events) && Object.values(shows).every(Boolean),
        `"${action}" in "${state}" when ${when}: ${JSON.stringify({ states: now, shows, events })}`).toBe(true);
      for (const event of events) {
        const count = tally(event.item);
        expect({ try: event.try, help: event.help }, `tries and hints for "${event.item}"`).toEqual({ try: ++count.tries, help: count.hints });
      }
      if (outcome.helps) tally(outcome.helps).hints++;
      if (state !== start && outcome.to === start) counted.clear();
      state = outcome.to;
    }
  }
  return { states, stateNow, walk };
}
