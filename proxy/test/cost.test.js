import assert from "node:assert/strict";
import test from "node:test";
import { costOf } from "../src/prices.js";

test("cost uses $0.042 per million input tokens", () => {
	assert.equal(costOf(1_000_000, "jev-1.13.0"), 0.042);
	assert.equal(costOf(0), 0);
});

test('Perplexity is the default price at $0.02 per million input tokens', () => {
	assert.equal(costOf(1_000_000), 0.02);
	assert.equal(costOf(1500, 'pplx-decider-v1.2'), 0.00003);
	assert.throws(() => costOf(-1), /Invalid billed/);
	assert.throws(() => costOf(0.5), /Invalid billed/);
});

test("cost uses each model's list price and rejects unknown models", () => {
	assert.equal(costOf(1_000_000, "@cf/cloudflare/clef-flash"), 0.09);
	assert.equal(costOf(1_000_000, "@cf/cloudflare/clef"), 0.24);
	assert.throws(() => costOf(1000, "unknown"), /model/i);
});
