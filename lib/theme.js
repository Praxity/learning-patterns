/** @param {string} hex */
const channels = hex => {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`Invalid colour ${hex}: expected # and six hex digits`);
  return [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16));
};

/** @param {string} hex */
function luminance(hex) {
  const [r, g, b] = channels(hex).map(value => value / 255).map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** @param {string} one @param {string} other */
export function contrast(one, other) {
  const [light, dark] = [luminance(one), luminance(other)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

/** @param {string} ink @param {string} paper @param {number} share */
function mix(ink, paper, share) {
  const under = channels(paper);
  return `#${channels(ink).map((value, index) => Math.round(value * share + under[index] * (1 - share)).toString(16).padStart(2, '0')).join('')}`;
}

/** @param {{ ink: string, paper: string, surfaces?: string[], current: { secondary: string, border: string } }} colours
 * @returns {{ secondary: string, border: string }} */
export function tintFromText({ ink, paper, surfaces = [], current }) {
  /** @param {number} share @param {number} least @param {string} otherwise */
  const tint = (share, least, otherwise) => {
    const colour = mix(ink, paper, share);
    return [paper, ...surfaces].every(surface => contrast(colour, surface) >= least) ? colour : otherwise;
  };
  return { secondary: tint(0.73, 4.5, current.secondary), border: tint(0.52, 3, current.border) };
}
