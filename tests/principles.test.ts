/**
 * 中立性ポリシーの原則を、コードの形で守るための検査。
 * データが正しいかではなく、「原則に反する処理が書き足されていないか」を見る。
 * 例外を増やすときは、下の一覧に理由を書いて追加する（＝判断を記録に残す）。
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { candidates2026, candidatesInDistrict } from "../lib/candidates2026.ts";
import { districts } from "../lib/election2026.ts";

const root = new URL("../", import.meta.url);

function sourceFiles(directory: string): string[] {
  return readdirSync(new URL(directory, root), {
    recursive: true,
    encoding: "utf8",
  })
    .filter((name) => /\.tsx?$/.test(name))
    .map((name) => `${directory}/${name.replaceAll("\\", "/")}`)
    .sort();
}

/** コメントは検査しない（「総合点は作らない」という説明文に反応させないため）。 */
function codeOf(file: string): string {
  return readFileSync(new URL(file, root), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

test("原則：候補者は届出順でだけ並べる。画面側のコードは並べ替えをしない", () => {
  // 並びの正本は lib/candidates2026.ts。全体も、選挙区ごとも、届出順になっている。
  assert.deepEqual(
    candidates2026.map((candidate) => candidate.id),
    districts.flatMap((district) =>
      candidatesInDistrict(district).map((candidate) => candidate.id),
    ),
  );
  for (const district of districts) {
    const orders = candidatesInDistrict(district).map(
      (candidate) => candidate.filingOrder,
    );
    assert.deepEqual(
      orders,
      [...orders].sort((a, b) => a - b),
      `${district} は届出順`,
    );
    assert.equal(new Set(orders).size, orders.length, `${district} に重複なし`);
  }

  // 画面側（app/・components/）で並べ替えを書いてよいのは、理由を記録した次のファイルだけ。
  const allowed: Record<string, string> = {
    "components/elections/election-hub.tsx":
      "質問を設問番号の順に並べる（候補者の並びではない）",
    "components/research/interview-stories.tsx":
      "取材の発言を、対象者の決まった順と質問の順に並べる（評価による並べ替えではない）",
  };
  const sorting = [...sourceFiles("app"), ...sourceFiles("components")].filter(
    (file) => /\.(sort|toSorted|reverse|toReversed)\(/.test(codeOf(file)),
  );
  assert.deepEqual(
    sorting,
    Object.keys(allowed).sort(),
    "画面側に並べ替えが増えています。候補者の順序を変えるものでないか確認し、理由を allowed に書いてください",
  );
});

test("原則：候補者の総合点・一致率・順位・おすすめを作らない", () => {
  // 点数・順位・近さ・おすすめを思わせる名前。使ってよいのは、理由を記録した次の名前だけ。
  const suspicious =
    /[A-Za-z_]*(score|rank|similarity|distance|recommend|matchrate|matchpercent|leaderboard)[A-Za-z_]*/gi;
  const allowed: Record<string, readonly string[]> = {
    // 動画の種類（本編→1分フラッシュ）の表示順。候補者の順位ではない。
    "lib/candidates2026.ts": ["rank"],
    // 取材ブロックを対象者の決まった順に並べるための番号。評価ではない。
    "components/research/interview-stories.tsx": ["subjectRank"],
    // 研究参加者の「理解度の課題」の採点。候補者の評価ではない。
    "lib/research-study.ts": [
      "ComprehensionScore",
      "scoreParticipantUnderstanding",
    ],
  };
  const found: Record<string, string[]> = {};
  for (const file of [
    ...sourceFiles("app"),
    ...sourceFiles("components"),
    ...sourceFiles("lib"),
  ]) {
    const names = [...new Set(codeOf(file).match(suspicious) ?? [])].sort();
    if (names.length) found[file] = names;
  }
  assert.deepEqual(
    found,
    Object.fromEntries(
      Object.entries(allowed).map(([file, names]) => [file, [...names].sort()]),
    ),
    "点数・順位・おすすめを思わせる名前が増えています。候補者を総合評価する処理でないか確認し、理由を allowed に書いてください",
  );
});
