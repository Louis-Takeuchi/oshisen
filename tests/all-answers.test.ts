/**
 * 全員の回答を見くらべる画面（/answers）の URL の決まり。
 * URL に持たせるのは選挙区だけ。それ以外の値は受け取らない。
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ALL_ANSWERS_PATH,
  allAnswersPath,
  parseAllAnswersDistrict,
} from "../lib/all-answers.ts";
import { districts } from "../lib/election2026.ts";

test("URLの district は2つの選挙区だけを受け取り、それ以外は無視する", () => {
  for (const district of districts)
    assert.equal(parseAllAnswersDistrict(district), district);
  for (const value of [
    undefined,
    null,
    "",
    "undecided",
    "TSUKUBA",
    "tsukuba ",
    ["tsukuba"],
    ["tsukuba", "tsuchiura"],
    1,
  ])
    assert.equal(parseAllAnswersDistrict(value), null, String(value));
});

test("選挙区を指定したURLは解釈し直すと同じ選挙区に戻り、指定なしは /answers", () => {
  assert.equal(ALL_ANSWERS_PATH, "/answers");
  assert.equal(allAnswersPath(), "/answers");
  assert.equal(allAnswersPath(null), "/answers");
  for (const district of districts) {
    const url = new URL(allAnswersPath(district), "https://example.test");
    assert.equal(url.pathname, "/answers");
    assert.deepEqual([...url.searchParams.keys()], ["district"]);
    assert.equal(
      parseAllAnswersDistrict(url.searchParams.get("district")),
      district,
    );
  }
});
