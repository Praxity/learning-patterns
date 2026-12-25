export const DEFAULT_MODEL = "pplx-decider-v1.2";
export const CLEF_MODEL = "@cf/cloudflare/clef";
export const JEV_MODEL = "jev-1.13.0";
export const PRICES = Object.freeze({
	"pplx-decider-v1.2": 0.02,
	"jev-1.13.0": 0.042,
	"@cf/cloudflare/clef-flash": 0.09,
	"@cf/cloudflare/clef": 0.24,
});

export function costNanoUsd(tokens, model = DEFAULT_MODEL) {
	if (!Object.hasOwn(PRICES, model)) throw new Error(`Unknown model: ${model}`);
	if (!Number.isSafeInteger(tokens) || tokens < 0) throw new Error("Invalid billed input tokens");
	const cost = tokens * Math.round(PRICES[model] * 1000);
	if (!Number.isSafeInteger(cost)) throw new Error("Input token cost is too large");
	return cost;
}

export function costOf(tokens, model = DEFAULT_MODEL) {
	return costNanoUsd(tokens, model) / 1e9;
}
