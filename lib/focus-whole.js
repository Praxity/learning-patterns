/** @param {HTMLElement} box @param {string} text */
export function focusWhole(box, text) {
  const document = box.ownerDocument, whole = document.createElement('p');
  whole.className = 'lp-visually-hidden';
  whole.tabIndex = -1;
  whole.setAttribute('data-lp-whole', '');
  whole.textContent = text;
  whole.addEventListener('blur', () => { if (document.activeElement !== whole) whole.remove(); });
  box.prepend(whole);
  whole.focus({ preventScroll: true });
}

/** @param {ParentNode} root */
export function clearFocusWhole(root) {
  const whole = /** @type {HTMLElement | null} */ (root.querySelector('[data-lp-whole]'));
  whole?.blur();
  whole?.remove();
}
