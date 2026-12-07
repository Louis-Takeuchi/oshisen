import assert from "node:assert/strict";
import { test } from "node:test";
import {
  candidates2026,
  candidatesInDistrict,
  isDemoData,
} from "../lib/candidates2026.ts";
import {
  districtCandidatesPath,
  districts,
  electionHubPaths,
} from "../lib/election2026.ts";
import {
  PREFECTURE_CANDIDATE_INFO_URL,
  PUBLIC_RECORDS_CHECKED_ON,
  districtPublicDocuments,
  filedCandidateRecords,
  filedRecordFor,
  isLinkableFiledUrl,
  nameWithReading,
  publicRecordsCheckedOnLabel,
} from "../lib/public-records.ts";

test("every listed candidate matches the prefectural commission's list, with no extras", () => {
  if (isDemoData) return;
  assert.equal(
    Object.keys(filedCandidateRecords).length,
    candidates2026.length,
    "one record per candidate",
  );
  for (const candidate of candidates2026) {
    const record = filedRecordFor(candidate);
    assert.ok(record, `${candidate.id}: record matches the filed name`);
    assert.equal(record.name, candidate.name, candidate.id);
    assert.equal(record.nameKana, candidate.nameKana, candidate.id);
    assert.equal(record.partyLabel, candidate.partyLabel, candidate.id);
    assert.equal(
      candidate.id,
      `${candidate.district}-${String(candidate.filingOrder).padStart(2, "0")}`,
      "the id carries the filing order used to look the record up",
    );
  }
  for (const district of districts) {
    assert.deepEqual(
      candidatesInDistrict(district).map((candidate) => candidate.filingOrder),
      candidatesInDistrict(district).map((_, index) => index + 1),
      `${district}: filing order has no gaps`,
    );
  }
});

test("filed addresses are kept as printed and only http(s) addresses become links", () => {
  for (const [id, record] of Object.entries(filedCandidateRecords)) {
    if (record.filedUrl === null) continue;
    assert.ok(isLinkableFiledUrl(record.filedUrl), id);
    assert.equal(record.filedUrl, record.filedUrl.trim(), id);
  }
  for (const unsafe of [
    "javascript:alert(1)",
    "https://user:pass@example.com/",
    "ftp://example.com/",
    "example.com",
    "",
  ]) {
    assert.equal(isLinkableFiledUrl(unsafe), false, unsafe);
  }
});

test("a record never attaches to a different person who happens to share the id", () => {
  assert.equal(filedRecordFor({ id: "tsukuba-01", name: "候補者A" }), null);
  assert.equal(filedRecordFor({ id: "tsukuba-99", name: "塚本 一也" }), null);
  assert.ok(filedRecordFor({ id: "tsukuba-01", name: "塚本　一也" }));
});

test("names carry their reading once, and never twice for all-kana names", () => {
  assert.equal(
    nameWithReading("宮内 もか", "みやうち もか"),
    "宮内 もか（みやうち もか）",
  );
  assert.equal(nameWithReading("うの のぶこ", "うの のぶこ"), "うの のぶこ");
  assert.equal(nameWithReading("よぎ", ""), "よぎ");
});

test("public documents point at the prefecture's site for both districts", () => {
  const prefecture = /^https:\/\/www\.pref\.ibaraki\.jp\//;
  assert.match(PREFECTURE_CANDIDATE_INFO_URL, prefecture);
  for (const district of districts) {
    assert.match(districtPublicDocuments[district].candidateListUrl, prefecture);
    assert.match(districtPublicDocuments[district].gazetteUrl, prefecture);
    assert.equal(
      districtCandidatesPath(district),
      `${electionHubPaths[district]}#candidates`,
    );
  }
  assert.notEqual(
    districtPublicDocuments.tsukuba.gazetteUrl,
    districtPublicDocuments.tsuchiura.gazetteUrl,
  );
  assert.match(PUBLIC_RECORDS_CHECKED_ON, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(publicRecordsCheckedOnLabel, /^\d{4}年\d{1,2}月\d{1,2}日$/);
});
