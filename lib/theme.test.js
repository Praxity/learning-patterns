import test from 'node:test';
import assert from 'node:assert/strict';
import { contrast, tintFromText } from './theme.js';

const current = { secondary: '#555c67', border: '#868d98' };

test('contrast matches the WCAG extremes', () => {
  assert.equal(contrast('#000000', '#ffffff'), 21);
  assert.equal(contrast('#777777', '#777777'), 1);
});

test('the default text colour gives nearly the default secondary text and border', () => {
  assert.deepEqual(tintFromText({ ink: '#16181d', paper: '#ffffff', surfaces: ['#f7f8fa'], current }), { secondary: '#55565a', border: '#868789' });
});

test('an author text colour tints both', () => {
  assert.deepEqual(tintFromText({ ink: '#2b1a3d', paper: '#fbf5ea', current }), { secondary: '#63556c', border: '#8f8390' });
});

test('a tint below 4.5:1 or 3:1 falls back to the current colour, each on its own', () => {
  assert.deepEqual(tintFromText({ ink: '#5a5a5a', paper: '#ffffff', current }), { secondary: '#555c67', border: '#868d98' });
  assert.deepEqual(tintFromText({ ink: '#404040', paper: '#ffffff', current }), { secondary: '#747474', border: '#868d98' });
});

test('when the current colour is too faint on the author page, the text colour is used', () => {
  assert.equal(tintFromText({ ink: '#8a8a8a', paper: '#1c1524', current }).secondary, '#8a8a8a');
  assert.equal(tintFromText({ ink: '#595959', paper: '#f0e0c0', current }).border, '#595959');
});

test('every surface counts, not only the page', () => {
  assert.equal(tintFromText({ ink: '#404040', paper: '#ffffff', surfaces: ['#eeeeee'], current }).secondary, '#555c67');
});

test('a colour that is not six hex digits is refused', () => {
  assert.throws(() => tintFromText({ ink: 'purple', paper: '#ffffff', current }), /Invalid colour purple/);
});
