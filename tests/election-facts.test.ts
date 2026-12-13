/**
 * 選挙の事実情報（日程・定数・投票所・開票）と、開票結果の入力の点検。
 * 値そのものは公式発表を人が確かめて入れる。ここでは、書き写しのまちがいで
 * 起きやすい食い違い（合計・件数・リンク先・漏れ）を見つける。
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { candidatesInDistrict, isDemoData } from "../lib/candidates2026.ts";
import { districts } from "../lib/election2026.ts";
import {
  ELECTION_FACTS_CHECKED_ON,
  districtElectionFacts,
  electionFactsCheckedOnLabel,
  electionSchedule,
  japaneseDateLabel,
  officialElectionLinks,
  prefectureDistricts,
  prefectureFacts,
} from "../lib/election-facts.ts";
import {
  districtHubFaq,
  prefectureHubFaq,
  resultsFaq,
  votematchFaq,
  votingGuideFaq,
} from "../lib/election-faq.ts";
import {
  districtResults,
  resultsCheckedAtLabel,
  resultsProblems,
  votesLabel,
  type DistrictResults,
} from "../lib/election-results.ts";

const officialHost = /(?:^|\.)(?:pref\.ibaraki\.jp|city\.tsukuba\.lg\.jp|city\.tsuchiura\.lg\.jp)$/;

test("県全体の数字は、県の概要（32選挙区・62名）と選挙区ごとの表の合計が合う", () => {
  assert.equal(prefectureFacts.districtCount, 32);
  assert.equal(prefectureFacts.seats, 62);
  assert.equal(prefectureFacts.uncontestedDistrictCount, 10);
  assert.equal(prefectureFacts.uncontestedSeats, 18);
  assert.equal(
    new Set(prefectureDistricts.map((district) => district.name)).size,
    prefectureDistricts.length,
    "選挙区名に重複なし",
  );
  // オシセンが載せている2選挙区は、県の表の定数と同じで、無投票ではない。
  for (const district of districts) {
    const row = prefectureDistricts.find((item) => item.district === district);
    assert.ok(row, district);
    assert.equal(row.seats, districtElectionFacts[district].seats, district);
    assert.equal(row.uncontested, false, district);
  }
  assert.equal(
    prefectureDistricts.filter((item) => item.district).length,
    districts.length,
  );
});

test("日程と確認日は、決まった形の日付で食い違いがない", () => {
  assert.match(ELECTION_FACTS_CHECKED_ON, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(japaneseDateLabel("2026-12-08"), "2026年12月8日");
  assert.equal(
    electionFactsCheckedOnLabel,
    japaneseDateLabel(ELECTION_FACTS_CHECKED_ON),
  );
  assert.ok(electionSchedule.noticeDate < electionSchedule.earlyVotingFrom);
  assert.ok(electionSchedule.earlyVotingFrom < electionSchedule.earlyVotingTo);
  assert.ok(electionSchedule.earlyVotingTo < electionSchedule.votingDate);
  for (const [iso, label] of [
    [electionSchedule.noticeDate, electionSchedule.noticeDateLabel],
    [electionSchedule.votingDate, electionSchedule.votingDateLabel],
  ])
    assert.ok(label.startsWith(japaneseDateLabel(iso)), label);
});

test("選挙区ごとの事実は2つの市で同じ項目がそろい、リンクは公式サイトだけ", () => {
  assert.equal(districtElectionFacts.tsukuba.earlyVotingSites.length, 11);
  assert.equal(districtElectionFacts.tsuchiura.earlyVotingSites.length, 6);
  for (const url of Object.values(officialElectionLinks))
    assert.match(new URL(url).hostname, officialHost, url);
  for (const district of districts) {
    const facts = districtElectionFacts[district];
    for (const url of [
      facts.noticeUrl,
      facts.pollingPlacesUrl,
      facts.earlyVotingUrl,
      facts.pastResultsUrl,
      ...facts.notices.map((notice) => notice.url),
    ]) {
      const parsed = new URL(url);
      assert.equal(parsed.protocol, "https:", url);
      assert.match(parsed.hostname, officialHost, url);
    }
    assert.ok(facts.notices.length > 0, district);
    for (const text of [
      facts.votingHours,
      facts.ticketName,
      facts.withoutTicket,
      facts.earlyVotingDeclaration,
      facts.eligibility,
      facts.movedRecently,
      facts.counting.startsAtLabel,
      facts.counting.place,
    ])
      assert.ok(text.trim().length > 0, district);
    const places = facts.earlyVotingSites.map((site) => site.place);
    assert.equal(new Set(places).size, places.length, `${district}: 会場に重複なし`);
    for (const site of facts.earlyVotingSites) {
      assert.match(site.hours, /^午前\d+時(?:\d+分)?〜午後\d+時$/, site.place);
      assert.ok(site.address.length > 0, site.place);
    }
    // 定数より候補者が多い（＝投票がある）ことを、掲載データと突き合わせる。
    if (!isDemoData)
      assert.ok(
        candidatesInDistrict(district).length > facts.seats,
        `${district}: 候補者数が定数を上回る`,
      );
  }
});

test("よくある質問は、質問が重複せず、答えが言い切りの文になっている", () => {
  const lists = [
    prefectureHubFaq,
    votematchFaq,
    ...districts.flatMap((district) => [
      districtHubFaq(district, candidatesInDistrict(district).length),
      votingGuideFaq(district),
      resultsFaq(district, candidatesInDistrict(district).length),
    ]),
  ];
  for (const list of lists) {
    assert.ok(list.length >= 3);
    assert.equal(
      new Set(list.map((item) => item.question)).size,
      list.length,
      "同じページに同じ質問がない",
    );
    for (const item of list) {
      assert.match(item.question, /？$/, item.question);
      assert.match(item.answer, /[。）]$/, item.question);
      // 点数・割合を思わせる書き方をしない。
      assert.doesNotMatch(item.answer, /\d+\s*[%％]/, item.question);
      for (const link of item.links ?? [])
        assert.ok(
          link.href.startsWith("/") || link.href.startsWith("https://"),
          link.href,
        );
    }
  }
  // 検索で名前の出る期日前投票所は、会場の表にある時間のまま答える。
  assert.match(votingGuideFaq("tsukuba")[0].answer, /イーアスつくば.*午前10時〜午後7時/);
  assert.match(votingGuideFaq("tsuchiura")[0].answer, /イオンモール土浦.*午前10時〜午後8時/);
});

test("開票結果は、開票前は空のまま。入力したら全員分・定数どおりでないと公開されない", () => {
  for (const district of districts) {
    const ids = candidatesInDistrict(district).map((candidate) => candidate.id);
    assert.deepEqual(
      resultsProblems(
        districtResults[district],
        ids,
        districtElectionFacts[district].seats,
      ),
      [],
      `${district}: 入力済みの結果に問題がある`,
    );
  }

  const ids = ["x-01", "x-02", "x-03"];
  const final: DistrictResults = {
    status: "final",
    checkedAt: "2026-12-13T22:40",
    sourceName: "茨城県選挙管理委員会「開票状況速報（確定）」",
    sourceUrl: officialElectionLinks.prefectureReturns,
    votes: { "x-01": 1200, "x-02": 980.5, "x-03": 400 },
    elected: ["x-01", "x-02"],
    turnout: null,
  };
  assert.deepEqual(resultsProblems(final, ids, 2), []);
  // 当選者が定数と合わない・得票の漏れ・別の選挙区の人・出典なしは、公開しない。
  assert.ok(resultsProblems(final, ids, 1).length > 0);
  assert.ok(
    resultsProblems({ ...final, votes: { "x-01": 1200 } }, ids, 2).length > 0,
  );
  assert.ok(
    resultsProblems({ ...final, elected: ["x-01", "y-09"] }, ids, 2).length > 0,
  );
  assert.ok(resultsProblems({ ...final, sourceUrl: null }, ids, 2).length > 0);
  assert.ok(resultsProblems({ ...final, checkedAt: null }, ids, 2).length > 0);
  // 途中経過は、当選者が定数に満たなくてもよい。
  assert.deepEqual(
    resultsProblems({ ...final, status: "counting", elected: [] }, ids, 2),
    [],
  );
  // 開票の途中では、当選者を入れない。開票率100％の開票速報は、定数の人数だけ入れる。
  assert.ok(resultsProblems({ ...final, status: "counting" }, ids, 2).length > 0);
  assert.deepEqual(
    resultsProblems({ ...final, status: "counting", countComplete: true }, ids, 2),
    [],
  );
  assert.ok(
    resultsProblems(
      { ...final, status: "counting", countComplete: true, elected: [] },
      ids,
      2,
    ).length > 0,
  );
  assert.ok(resultsProblems({ ...final, countComplete: true }, ids, 2).length > 0);
  // 開票前に数字だけ入っている状態も、公開しない。
  assert.ok(
    resultsProblems({ ...final, status: "before" }, ids, 2).length > 0,
  );
  assert.equal(resultsCheckedAtLabel("2026-12-13T22:05"), "2026年12月13日 22時05分");
  assert.equal(votesLabel(12345), "12,345票");
  assert.equal(votesLabel(980.5), "980.5票");
});
