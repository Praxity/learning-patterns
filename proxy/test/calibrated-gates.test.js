import test from "node:test";
import assert from "node:assert/strict";
import { confidenceGate } from "../logic/06-misconceptions.js";
import { labelAnswers } from "../logic/16-fixture-data.js";
const model = "@cf/cloudflare/clef";

test('study belief gates keep their calibrated value for each model', () => {
 assert.equal(confidenceGate(model),0.25);
 assert.equal(confidenceGate('@cf/cloudflare/clef-flash'),0.5);
 for (const other of [undefined,'jev-1.13.0','pplx-decider-v1.2']) assert.equal(confidenceGate(other),0.65);
});
test('27B fixture calibration preserves inclusive positive and negative boundaries', () => {
 const a = Object.fromEntries(['work_deadline','reason','new_date','impact','agreement','blame'].map(key => [key,{noul:0}]));
 a.work_deadline.noul = 0.625; a.agreement.noul = 0.6;
 assert.equal(labelAnswers(a,model).work_deadline,'met');
 assert.equal(labelAnswers(a,model).agreement,'met');
 assert.equal(labelAnswers({...a,work_deadline:{noul:0.6249}},model).work_deadline,'unsure');
 assert.equal(labelAnswers({...a,agreement:{noul:0.5999}},model).agreement,'unsure');
 assert.equal(labelAnswers({...a,work_deadline:{noul:0.375}},model).work_deadline,'missed');
 assert.equal(labelAnswers({...a,agreement:{noul:0.4}},model).agreement,'missed');
 for (const other of [undefined,'jev-1.13.0','pplx-decider-v1.2','@cf/cloudflare/clef-flash']) {
  assert.equal(labelAnswers(a,other).work_deadline,'unsure');
  assert.equal(labelAnswers(a,other).agreement,'unsure');
 }
});
