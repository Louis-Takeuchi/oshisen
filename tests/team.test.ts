import assert from "node:assert/strict";
import { test } from "node:test";
import { candidates2026 } from "../lib/candidates2026.ts";
import {
  getTeamAnswer,
  teamMembers,
  teamQuestions,
  type TeamMember,
} from "../lib/team.ts";

test("the two supplied portraits belong to the correct named operators and roles", () => {
  assert.deepEqual(
    teamMembers.map(
      ({ id, fullName, role, photo, responsibilities }) => ({
        id,
        fullName,
        role,
        src: photo.src,
        responsibilities: responsibilities.map(({ label }) => label),
      }),
    ),
    [
      {
        id: "oya",
        fullName: "大屋諒",
        role: "代表",
        src: "/team/oya.jpg",
        responsibilities: ["企画", "取材", "営業"],
      },
      {
        id: "takeuchi",
        fullName: "竹内琉瑛",
        role: "共同代表",
        src: "/team/takeuchi.jpg",
        responsibilities: ["開発", "デザイン", "研究"],
      },
    ],
  );
});

test("career lines are published only as supplied", () => {
  assert.deepEqual(
    teamMembers.map(({ id, career }) => [id, career ?? null]),
    [
      ["oya", ["S高等学校 2年", "茨城frogs 7期生（テーマ：20代の投票率向上）"]],
      [
        "takeuchi",
        [
          "安心マップ 代表",
          "茨城県立土浦第一高等学校",
          "書籍『放課後の哲学』（あっぷる出版社）執筆者の一人",
          "TOKYO STARTUP GATEWAY 2026 W受賞",
          "慶應医学部主催健康医療ベンチャー大賞 学生ビジネスチャレンジ部門 第三位",
          "日本科学協会サイエンスメンタープログラム採択",
        ],
      ],
    ],
  );
});

test("personality, days off and interests reproduce the provided answers without inference", () => {
  assert.deepEqual(
    teamMembers.map(({ answers }) => answers),
    [
      {
        personality: "クレイジーネゴシエーター",
        "day-off": "政策提言立案",
        favorite: "サッカー観戦、ランニング",
      },
      {
        personality: "見習い科学哲学者",
        "day-off": "本と論文を読む",
        favorite: "認知科学、AI開発、日本古代史探究",
      },
    ],
  );
  assert.equal(new Set(teamQuestions.map(({ id }) => id)).size, 7);
  for (const member of teamMembers) {
    for (const question of teamQuestions.slice(3)) {
      assert.equal(getTeamAnswer(member, question.id), null, question.id);
    }
  }
});

test("blank answers stay unpublished, and provided answers retain their wording", () => {
  const draft: TeamMember = {
    ...teamMembers[0],
    answers: { personality: "  ", "day-off": "\n本人からの回答\n" },
  };
  assert.equal(getTeamAnswer(draft, "personality"), null);
  assert.equal(getTeamAnswer(draft, "day-off"), "本人からの回答");
  assert.equal(getTeamAnswer(draft, "decision"), null);
});

test("operators are separate from electoral candidate data", () => {
  const candidateIds = new Set<string>(candidates2026.map(({ id }) => id));
  for (const member of teamMembers) {
    assert.equal(candidateIds.has(member.id), false);
    assert.equal(
      candidates2026.some(({ name }) => name === member.fullName),
      false,
    );
  }
});
