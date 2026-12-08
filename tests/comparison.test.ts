/**
 * 2人の比較（/compare）の処理。データの中身ではなく、決まりを検査する：
 * 2人は届出順、差は2人に対称、変わるのは質問の並びだけ、合計は作らない。
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { candidatesInDistrict } from "../lib/candidates2026.ts";
import {
  answerDifference,
  arrangeQuestions,
  comparedCandidates,
  comparisonPath,
  differenceLabel,
  parseComparisonParams,
} from "../lib/comparison.ts";
import { districts, questionsForDistrict } from "../lib/election2026.ts";

const district = districts.find(
  (value) => candidatesInDistrict(value).length >= 2,
);

test("URLの a・b・order を解釈し、掲載外・重複・別の選挙区は無視する", () => {
  assert.deepEqual(parseComparisonParams({}), {
    district: null,
    firstId: "",
    secondId: "",
    order: "question",
  });
  assert.equal(
    parseComparisonParams({ a: "no-such-candidate", b: ["x"], order: "rank" })
      .firstId,
    "",
  );
  if (!district) return;
  const [first, second] = candidatesInDistrict(district);
  assert.deepEqual(parseComparisonParams({ a: first.id }), {
    district,
    firstId: first.id,
    secondId: "",
    order: "question",
  });
  assert.deepEqual(
    parseComparisonParams({ a: second.id, b: first.id, order: "diff" }),
    { district, firstId: second.id, secondId: first.id, order: "difference" },
  );
  // 同じ人を2回、配列で渡された値、b だけ。
  assert.equal(parseComparisonParams({ a: first.id, b: first.id }).secondId, "");
  assert.equal(parseComparisonParams({ a: [first.id] }).firstId, "");
  assert.equal(parseComparisonParams({ b: second.id }).firstId, second.id);
  // 選挙区が違う2人目は入れない。
  const other = districts
    .filter((value) => value !== district)
    .flatMap((value) => candidatesInDistrict(value))[0];
  if (other)
    assert.equal(
      parseComparisonParams({ a: first.id, b: other.id }).secondId,
      "",
    );
});

test("共有用のURLは、選んだ内容だけを持ち、解釈すると同じ選択に戻る", () => {
  assert.equal(comparisonPath({}), "/compare");
  if (!district) return;
  const [first, second] = candidatesInDistrict(district);
  assert.equal(comparisonPath({ firstId: first.id }), `/compare?a=${first.id}`);
  const path = comparisonPath({
    firstId: second.id,
    secondId: first.id,
    order: "difference",
  });
  assert.equal(path, `/compare?a=${second.id}&b=${first.id}&order=diff`);
  const params = Object.fromEntries(new URL(path, "http://localhost").searchParams);
  assert.deepEqual(parseComparisonParams(params), {
    district,
    firstId: second.id,
    secondId: first.id,
    order: "difference",
  });
});

test("2人は、選んだ順ではなく届出順に並ぶ", () => {
  if (!district) return;
  const [first, second] = candidatesInDistrict(district);
  for (const ids of [
    [first.id, second.id],
    [second.id, first.id],
  ])
    assert.deepEqual(
      comparedCandidates(district, ids).map((candidate) => candidate.id),
      [first.id, second.id],
    );
});

test("一問ごとの段階差は対称で、7段階で答えていなければ数えない", () => {
  assert.equal(answerDifference(2, 6), 4);
  assert.equal(answerDifference(6, 2), 4);
  assert.equal(answerDifference(4, 4), 0);
  assert.equal(answerDifference(null, 4), null);
  assert.equal(answerDifference(4, undefined), null);
  assert.equal(differenceLabel(0), "2人は同じ回答");
  assert.equal(differenceLabel(3), "3段階ちがう");
});

test("「違いが大きい順」は質問の並びだけを変え、同じ差は質問の順、数えられない質問は後ろ", () => {
  const questions = questionsForDistrict("tsukuba");
  const differences = [1, null, 4, 1, 0, 4, null, 2];
  const differenceOf = (question: (typeof questions)[number]) =>
    differences[questions.indexOf(question)] ?? null;

  const asIs = arrangeQuestions(questions, differenceOf, "question");
  assert.deepEqual(asIs.comparable, questions);
  assert.deepEqual(asIs.notComparable, []);

  const arranged = arrangeQuestions(questions, differenceOf, "difference");
  const position = (question: (typeof questions)[number]) =>
    questions.indexOf(question);
  assert.deepEqual(arranged.comparable.map(position), [2, 5, 7, 0, 3, 4]);
  assert.deepEqual(arranged.notComparable.map(position), [1, 6]);
  // 質問は増えも減りもしない。
  assert.equal(
    arranged.comparable.length + arranged.notComparable.length,
    questions.length,
  );
});
