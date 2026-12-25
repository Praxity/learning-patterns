import { CLEF_CHOICE_CONFIDENT } from "./shared.js";

export const CONFIDENT = 0.65;
export const CLEF_CONFIDENT = 0.5;
export const ANSWER_LIMIT = 1500;
export const MISCONCEPTION_KEYS = ["rereading", "highlighting", "cramming", "watching"];

/** @param {string} model @returns {number} */
export function confidenceGate(model) {
	return model === "@cf/cloudflare/clef" ? CLEF_CHOICE_CONFIDENT : model === "@cf/cloudflare/clef-flash" ? CLEF_CONFIDENT : CONFIDENT;
}
