import assert from "node:assert/strict";
import test from "node:test";
import { buildRequest } from "../src/worker.js";
import { blocks as demos } from "../src/registry.js";

test("16-fixtures refuses an answer over 800 characters", () => {
	assert.match(jevRequest({ block: "16-fixtures", fields: { answer: "x".repeat(801) } }).error, /too long/);
});

test("every built demo has a matching id and valid question types", () => {
	for (const [id, demo] of Object.entries(demos)) {
		assert.equal(demo.id, id);
		if (!Object.keys(demo.fields).length) continue;
		const input = Object.fromEntries(Object.keys(demo.fields).map((k) => [k, demo.sample?.[k] ?? "sample text"]));
		const { questions } = demo.build(input);
		for (const [qid, q] of Object.entries(questions)) {
			assert.ok(["noul", "choice", "score"].includes(q.type), `${id}.${qid} type`);
			if (q.type === "choice") assert.ok(Object.keys(q.criteria).length >= 2 && Object.keys(q.criteria).length <= 255, `${id}.${qid} options`);
			if (q.type === "score") assert.ok(q.criteria.length >= 2 && q.criteria.length <= 10, `${id}.${qid} levels`);
		}
	}
});

function jevRequest(body) { return buildRequest(body, "jev"); }
