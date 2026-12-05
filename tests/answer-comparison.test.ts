import assert from "node:assert/strict";
import { test } from "node:test";
import { answerGap } from "../lib/answer-comparison.ts";

test("回答の差は1問の中だけで数え、3段階以上はまとめる", () => {
  assert.equal(answerGap(4, 4), 0);
  assert.equal(answerGap(5, 4), 1);
  assert.equal(answerGap(2, 4), 2);
  assert.equal(answerGap(1, 4), 3);
  assert.equal(answerGap(1, 7), 3);
});

test("どちらかが7段階で答えていない質問は比べない", () => {
  assert.equal(answerGap(null, 4), null);
  assert.equal(answerGap(4, null), null);
  assert.equal(answerGap(undefined, undefined), null);
});
