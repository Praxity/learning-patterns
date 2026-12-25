/** @param {HTMLElement} element */
export function clearFocusMessage(element) {
  element.querySelector('[data-lp-focus-message]')?.remove();
}

/** @param {HTMLElement} element @param {string} message */
export function focusWithMessage(element, message) {
  clearFocusMessage(element);
  if (message) {
    const note = element.ownerDocument.createElement('span');
    note.className = 'lp-visually-hidden';
    note.setAttribute('data-lp-focus-message', '');
    note.textContent = `\u00a0${message}`;
    element.append(note);
  }
  element.focus({ preventScroll: true });
}
