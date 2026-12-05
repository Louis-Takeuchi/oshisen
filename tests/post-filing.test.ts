import assert from "node:assert/strict";
import { test } from "node:test";
import {
  candidates2026,
  candidatesInDistrict,
  flashVideoFor,
  hasPolicyAnswers,
  mainVideoFor,
  orderedVideosFor,
  publishedMainVideoCount,
  VIDEO_TYPE_ORDER,
  videoTypeLabel,
} from "../lib/candidates2026.ts";
import { districts, sentQuestions } from "../lib/election2026.ts";
import {
  SHOW_QUESTION_SHORTS,
  getQuestionShort,
  questionShortEmbedUrl,
} from "../lib/question-shorts.ts";
import { siteEventProperties, trackSiteEvent } from "../lib/visitor-events.ts";
import {
  OFFICIAL_YOUTUBE_CHANNEL_URL,
  talkPlaylistUrl,
  withYouTubeUtm,
} from "../lib/talk-links.ts";

test("候補者の並びは選挙区ごとの届出順で、未回答・動画なしの人も行を落とさない", () => {
  for (const district of districts) {
    const list = candidatesInDistrict(district);
    const orders = list.map((candidate) => candidate.filingOrder);
    assert.deepEqual(orders, [...orders].sort((a, b) => a - b), district);
  }
  // 回答・動画の有無は表示の出し分けだけに使い、一覧からは外さない。
  for (const candidate of candidates2026) {
    assert.equal(typeof hasPolicyAnswers(candidate.id), "boolean");
    const main = mainVideoFor(candidate.id);
    if (main) assert.equal(videoTypeLabel(main.videoType), "本編");
    const flash = flashVideoFor(candidate.id);
    if (flash) assert.equal(videoTypeLabel(flash.videoType), "1分間フラッシュ");
  }
  assert.equal(
    publishedMainVideoCount,
    candidates2026.filter((candidate) => mainVideoFor(candidate.id)).length,
  );
  assert.equal(videoTypeLabel("main"), "本編");
  assert.equal(videoTypeLabel("flash"), "1分間フラッシュ");
  assert.equal(videoTypeLabel("フル動画"), "本編");
  // 候補者ごとの動画は、全員同じ種別の順（本編→1分間フラッシュ→人となり→政策）。
  for (const candidate of candidates2026) {
    const ranks = orderedVideosFor(candidate.id).map((video) =>
      VIDEO_TYPE_ORDER.indexOf(videoTypeLabel(video.videoType)),
    );
    assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b), candidate.id);
  }
});

test("YouTubeへのリンクだけにUTMを付け、再生リスト未設定なら公式チャンネルを開く", () => {
  assert.equal(
    withYouTubeUtm("https://www.youtube.com/watch?v=aqz-KE-bpKQ"),
    "https://www.youtube.com/watch?v=aqz-KE-bpKQ&utm_source=oshisen&utm_medium=site&utm_campaign=ibaraki2026",
  );
  assert.match(withYouTubeUtm("https://youtu.be/aqz-KE-bpKQ"), /utm_campaign=ibaraki2026$/);
  for (const other of ["https://example.com/a", "http://www.youtube.com/watch?v=x", "not a url"]) {
    assert.equal(withYouTubeUtm(other), other);
  }
  // 再生リストは選挙区ごと。未設定・不正なURLなら公式チャンネルを開く。
  const empty = { tsukuba: "", tsuchiura: "https://example.com/playlist?list=PL1234567890" };
  assert.equal(talkPlaylistUrl("tsukuba", empty), withYouTubeUtm(OFFICIAL_YOUTUBE_CHANNEL_URL));
  assert.equal(talkPlaylistUrl("tsuchiura", empty), withYouTubeUtm(OFFICIAL_YOUTUBE_CHANNEL_URL));
  for (const district of districts) {
    assert.match(
      talkPlaylistUrl(district),
      /^https:\/\/www\.youtube\.com\/playlist\?list=[\w-]+&utm_source=oshisen&utm_medium=site&utm_campaign=ibaraki2026$/,
    );
  }
  assert.notEqual(talkPlaylistUrl("tsukuba"), talkPlaylistUrl("tsuchiura"));
});

test("ショート動画は承認済みの設問だけ。スイッチを切ると全部消える", () => {
  const rows = [
    { questionId: "P01", shortVideoId: "aqz-KE-bpKQ", shortSeconds: 58, shortTranscript: " 文字起こし " },
    { questionId: "P02", shortVideoId: "", shortSeconds: null, shortTranscript: "" },
    { questionId: "P03", shortVideoId: "javascript:alert(1)", shortSeconds: 10, shortTranscript: "" },
    { questionId: "P04", shortVideoId: "aqz-KE-bpKQ", shortSeconds: 0, shortTranscript: "" },
  ];
  assert.deepEqual(getQuestionShort("P01", true, rows), {
    questionId: "P01",
    videoId: "aqz-KE-bpKQ",
    seconds: 58,
    transcript: "文字起こし",
  });
  // 未承認（取り込みで空になる）・不正なID・存在しない設問は、行ごと出さない。
  assert.equal(getQuestionShort("P02", true, rows), undefined);
  assert.equal(getQuestionShort("P03", true, rows), undefined);
  assert.equal(getQuestionShort("P99", true, rows), undefined);
  assert.equal(getQuestionShort("P04", true, rows)?.seconds, null);
  for (const row of rows) assert.equal(getQuestionShort(row.questionId, false, rows), undefined);
  assert.equal(typeof SHOW_QUESTION_SHORTS, "boolean");
  // 自動再生しない・youtube-nocookie を使う。
  assert.equal(
    questionShortEmbedUrl("aqz-KE-bpKQ"),
    "https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ?playsinline=1&rel=0",
  );
});

test("計測イベントは決めた項目だけ。答えの中身・候補者名・余分な値は送らない", () => {
  const questionId = sentQuestions[0].id;
  assert.deepEqual(siteEventProperties({ name: "entry_vote_click", device: "mobile" }), { device: "mobile" });
  assert.deepEqual(siteEventProperties({ name: "entry_video_click", device: "pc" }), { device: "pc" });
  assert.deepEqual(siteEventProperties({ name: "candidate_video_click", district: "tsuchiura" }), { district: "tsuchiura" });
  assert.deepEqual(siteEventProperties({ name: "short_open", questionId }), { questionId });
  assert.deepEqual(siteEventProperties({ name: "short_close", questionId, seconds: 12.6 }), { questionId, seconds: 13 });
  assert.deepEqual(siteEventProperties({ name: "short_close", questionId, seconds: 999999 }), { questionId, seconds: 3600 });
  assert.deepEqual(siteEventProperties({ name: "question_answered", questionId, shortOpened: true }), { questionId, shortOpened: true });
  // 余分なフィールド（答え・候補者名など）は、渡されても出力に入らない。
  const leaky = { name: "question_answered", questionId, shortOpened: false, answer: 7, candidateName: "x" } as never;
  assert.deepEqual(siteEventProperties(leaky), { questionId, shortOpened: false });
  for (const bad of [
    { name: "entry_vote_click", device: "tablet" },
    { name: "candidate_video_click", district: "mito" },
    { name: "short_open", questionId: "P99" },
    { name: "short_close", questionId, seconds: Number.NaN },
    { name: "unknown_event" },
  ]) {
    assert.equal(siteEventProperties(bad as never), null);
  }
  // ブラウザ外・計測停止中は送らない。
  assert.equal(trackSiteEvent({ name: "short_open", questionId }), false);
});
