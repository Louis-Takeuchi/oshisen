import assert from "node:assert/strict";
import { withoutCandidateText } from "./helpers/candidate-text.mjs";
import test from "node:test";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { project, projectLabel } from "../lib/project.ts";
import {
  districtCandidatesPath,
  districts,
  electionHubPaths,
  sentQuestions,
  questionPath,
} from "../lib/election2026.ts";
import {
  DEMO_DATA_BANNER_TEXT,
  candidates2026,
  candidatesInDistrict,
  hasPublishedCandidates,
  isDemoData,
  mainVideoFor,
} from "../lib/candidates2026.ts";
import {
  PREFECTURE_CANDIDATE_INFO_URL,
  districtPublicDocuments,
  filedRecordFor,
  nameWithReading,
} from "../lib/public-records.ts";
import { comparisonPath } from "../lib/comparison.ts";
import { allAnswersPath } from "../lib/all-answers.ts";
import { publicPagePaths } from "../lib/seo.ts";
import {
  PREFECTURE_HUB_PATH,
  VOTEMATCH_PATH,
  districtAnswersPaths,
  districtElectionFacts,
  electionResultsPaths,
  prefectureFacts,
  votingGuidePaths,
} from "../lib/election-facts.ts";
import {
  districtHubFaq,
  prefectureHubFaq,
  resultsFaq,
  votematchFaq,
  votingGuideFaq,
} from "../lib/election-faq.ts";
import {
  RESULTS_PENDING_LABEL,
  districtResults,
  isCountComplete,
  resultsStatusLabel,
  votesLabel,
} from "../lib/election-results.ts";
import { SHOW_RESULTS_BOARD_ON_HOME, isArchive } from "../lib/site-phase.ts";
import { archivedElections, upcomingElections } from "../lib/elections.ts";
import { isMessageReceptionOpen } from "../lib/messages/config.ts";
import {
  operationsStatement,
  responsibleAdult,
  responsibleAdultDuties,
} from "../lib/operations.ts";
const { default: worker } = await import("../dist/server/index.js");
async function render(path) {
  return worker.fetch(
    new Request(`http://localhost${path}`, {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) },
    },
    { waitUntil() {}, passThroughOnException() {} },
  );
}
function assertNoCandidateFixturesOrScores(html, pathname) {
  let content = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, "")
    .replace(/<[^>]+>/g, " ");
  // These policy pages explain why excluded candidates must never receive 0%.
  if (pathname === "/neutrality" || pathname === "/method") {
    content = content.replace(
      /0％(?=その他の評価値を付与しません|や中立に置き換えません)/gu,
      "",
    );
  }
  assert.doesNotMatch(
    content,
    /山田\s*太郎|佐藤\s*美咲|高橋\s*健|田中\s*彩/,
    pathname,
  );
  // デモ表示中（isDemoData）は候補者A〜Dを意図して出しているため、名前の検査は通常運用時のみ。
  if (!isDemoData) {
    assert.doesNotMatch(content, /候補者[ＡＢＣＤABCD]/, pathname);
  }
  // 点数・一致度の検査はオシセン側の文言が対象。本人の回答文（「77％」など）は除いて調べる。
  // 開票結果に書き写す選管発表の投票率・開票率は、一致度ではないので除く。
  assert.doesNotMatch(
    withoutCandidateText(content).replace(
      /(投票率|開票率)は?\s*\d+(\.\d+)?\s*[%％]/g,
      "",
    ),
    /一致度\s*[:：]?\s*\d|\d+\s*[%％]|近い候補者が見つかり/,
    pathname,
  );
}

test("home opens with the two entrances and the filing-order candidate list (post-filing spec v1.1)", async () => {
  assert.equal(project.electionYear, 2026);
  assert.deepEqual(project.districts, ["つくば市選挙区", "土浦市選挙区"]);
  const response = await render("/");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /lang="ja"/);
  assert.match(html, /政治家の/);
  assert.match(html, /href="\/diagnosis"/);
  assert.match(html, /href="\/candidates"/);
  assert.match(html, /href="\/talk"/);
  assert.match(html, /つくば市選挙区/);
  assert.ok(html.includes(projectLabel));
  assert.match(html, /候補者と同じ質問/);
  // 入口の2択：01 は /diagnosis（同じタブ）、02 は YouTube（別タブ・UTM付き）。並びは 01 → 02。
  // 12/14以降（アーカイブ）は、見出しだけ「候補者の考えを知る」に変わる。カードの並びは同じ。
  assert.match(html, isArchive ? /候補者の考えを知る/ : /まず、どっちから知る？/);
  assert.match(html, /どちらから見ても、あとでもう一方に移れます。/);
  const voteCard = html.indexOf("</i>政策で比べる");
  const videoCard = html.indexOf("</i>人柄を知る");
  assert.ok(voteCard > 0 && videoCard > voteCard, "01 comes before 02");
  assert.match(html, /ボートマッチ/);
  assert.match(
    html,
    /<a\b[^>]*href="https:\/\/www\.youtube\.com\/[^"]*utm_source=oshisen&amp;utm_medium=site&amp;utm_campaign=ibaraki2026"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/,
  );
  // ヒーローは見出しとステータスだけ。旧ヒーローの大きなロゴ・公式マスコットの枠は出さない。
  assert.match(html, /2026 茨城県議選/);
  if (isArchive) {
    // 選挙期間中の文言を残さない。帯・結果と記録への入口を出す。当選の印はトップに付けない。
    assert.match(html, /12月13日 投票終了/);
    assert.doesNotMatch(html, /投票日 12月13日（日）|Phase 0 公開中/);
    assert.match(html, /12\/13 投票終了/);
    // 開票結果のボードをトップに残す設定のあいだは、ボードが「投票が終わりました」のカードの代わりになる。
    const boardOnHome =
      SHOW_RESULTS_BOARD_ON_HOME &&
      !isDemoData &&
      districts.some(
        (district) =>
          districtResults[district].status === "final" ||
          isCountComplete(districtResults[district]),
      );
    assert.match(html, boardOnHome ? /id="results-board-title"/ : /投票が終わりました/);
    if (boardOnHome) assert.doesNotMatch(html, /id="after-vote-title"/);
    else assert.doesNotMatch(html, /id="results-board-title"/);
    for (const href of [
      "/ibaraki-2026/tsukuba/results",
      "/ibaraki-2026/tsuchiura/results",
      "/ibaraki-2026/archive",
      "/archive",
    ])
      assert.ok(html.includes(`href="${href}"`), href);
    assert.match(html, /この選挙で掲載したもの/);
    const homeText = html.replace(/<[^>]+>/g, "");
    assert.doesNotMatch(homeText, /落選/);
    if (boardOnHome) {
      // ボードは届出順のまま。途中経過の選挙区は数字を出さず「確定結果を確認中」。
      for (const district of districts)
        if (
          districtResults[district].status !== "final" &&
          !isCountComplete(districtResults[district])
        )
          for (const votes of Object.values(districtResults[district].votes))
            assert.ok(!homeText.includes(votesLabel(votes)), `${district}: 途中経過は出さない`);
    } else assert.doesNotMatch(homeText, /当選|\d票/);
  } else assert.match(html, /投票日 12月13日（日）/);
  assert.doesNotMatch(html, /公式マスコット/);
  // 候補者一覧：届出順・未回答／動画なしもそのまま表示。
  assert.match(html, /掲載は届出順/);
  assert.match(
    html,
    isArchive ? /Phase 0 アーカイブ（2026年12月の選挙時点）/ : /Phase 0 公開中/,
  );
  assert.match(
    html,
    isArchive
      ? /2026年の選挙で、候補者の回答と対談動画を掲載しました/
      : /候補者の回答を掲載しています/,
  );
  assert.doesNotMatch(html, /プロトタイプ|Phase 0 準備中|12月4日から|収録中/);
  if (isDemoData) {
    assert.match(html, /デモ表示中/);
    assert.match(html, /未回答/);
    assert.match(html, /動画なし/);
  } else {
    assert.doesNotMatch(html, /デモ/);
    // 上部の告示帯は出さない（2026-12-04 運営判断で削除）。
    assert.doesNotMatch(html, /12\/4 告示/);
    if (hasPublishedCandidates) {
      assert.match(
        html,
        new RegExp(`${candidates2026.length}(?:<!-- -->)?人`),
        "status shows the number of listed candidates",
      );
    }
  }
  // 誘導する言い方は使わない（仕様 第6章）。告示帯の「おすすめ」はしていません、は除く。
  assert.doesNotMatch(html, /あなたに合う候補|一致度ランキング/);
  assert.match(html, /インタビュー動画/);
  assert.doesNotMatch(html, /Podcast/);
  assert.match(html, /一問ずつ/);
  assertNoCandidateFixturesOrScores(html, "/");
  assert.doesNotMatch(
    html,
    /codex-preview|react-loading-skeleton|Starter Project|Your site is taking shape/,
  );
  assert.match(html, /property="og:image"/);
});

test("all current public routes render without fictional candidates or match scores", async () => {
  for (const path of [
    "/news",
    "/diagnosis",
    "/questions",
    "/results",
    "/candidates",
    "/compare",
    "/answers",
    "/saved",
    "/issues",
    "/talk",
    "/q/p01",
    "/q/t01",
    "/q/u02",
    "/about",
    "/method",
    "/sources",
    "/neutrality",
    "/privacy",
    "/interests",
    "/stories",
    "/research",
    "/policy-register",
    "/guides/high-school-election",
    "/tsukuba/elections",
    "/tsuchiura/elections",
    "/ibaraki-2026",
    "/ibaraki-2026/votematch",
    "/ibaraki-2026/tsukuba",
    "/ibaraki-2026/tsuchiura",
    "/ibaraki-2026/tsukuba/answers",
    "/ibaraki-2026/tsuchiura/answers",
    "/ibaraki-2026/tsukuba/results",
    "/ibaraki-2026/tsuchiura/results",
    "/ibaraki-2026/archive",
  ]) {
    const response = await render(path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.match(html, /<main\b/, path);
    assert.match(html, /id="main"/, path);
    assertNoCandidateFixturesOrScores(html, path);
    if (path !== "/questions") {
      assert.match(html, /つくば市選挙区・土浦市選挙区/, path);
    }
  }
});

test("question pages serve the sent wording, level switching and the filing-order answers", async () => {
  for (const question of sentQuestions) {
    const pathname = questionPath(question);
    const response = await render(pathname);
    assert.equal(response.status, 200, pathname);
    const html = await response.text();
    assert.ok(html.includes(question.text), `${pathname}: original text`);
    assert.ok(html.includes(question.themeLabel), pathname);
    // 最初は原文（候補者が答えた文）。切り替えは「原文」「やさしい」の2つだけ。
    assert.match(html, /aria-pressed="true"[^>]*>原文<\/button>/, pathname);
    assert.match(html, />やさしい<\/button>/, pathname);
    assert.doesNotMatch(html, />ふつう<\/button>/, pathname);
    assert.match(html, /候補者にも、この文のまま聞いています（7段階＋理由400〜600字）/, pathname);
    assert.match(html, /あなたならどう答える？/, pathname);
    if (hasPublishedCandidates) {
      assert.match(html, /候補者の回答（届出順）/, pathname);
    } else {
      assert.match(
        html,
        /候補者の回答は、立候補届出の確認後に届出順でここに並びます/,
        pathname,
      );
    }
    assert.doesNotMatch(html, /12月4日（告示日）以降/, pathname);
    assert.ok(
      html.includes(`/share/q-${question.slug}.png`),
      `${pathname}: per-question share image`,
    );
    assertNoCandidateFixturesOrScores(html, pathname);
  }
  // 旧版の草案の文言は、どのページにも出ない。
  const issues = await (await render("/issues")).text();
  assert.doesNotMatch(issues, /公共交通への行政支援を、今より増やすべきだと思う/);
  assert.match(issues, /候補者送付版（2026年10月30日）/);
  for (const question of sentQuestions) {
    assert.ok(issues.includes(`href="${questionPath(question)}"`), question.id);
  }
});

test("district hubs list every candidate in filing order, and every candidate page carries the same public sources", async () => {
  if (isDemoData || !hasPublishedCandidates) {
    // 架空データのあいだは、検索に載る選挙区ハブに候補者を出さない。
    for (const district of districts) {
      const hub = await (await render(electionHubPaths[district])).text();
      assert.doesNotMatch(hub, /href="\/candidates\//, district);
    }
    return;
  }
  const escapeHtml = (value) => value.replace(/&/g, "&amp;");
  for (const district of districts) {
    const expected = candidatesInDistrict(district);
    const hub = await (await render(electionHubPaths[district])).text();
    assert.match(hub, /<section\b[^>]*id="candidates"/, district);
    // 候補者一覧の区画（#candidates）より後を数える。上の開票結果のボードにも同じ届出順で名前が出る。
    const list = hub.slice(hub.search(/<section\b[^>]*id="candidates"/));
    assert.deepEqual(
      [...list.matchAll(/href="\/candidates\/([a-z]+-\d+)"/g)].map(
        ([, id]) => id,
      ),
      expected.map((candidate) => candidate.id),
      `${district}: everyone, once, in filing order`,
    );
    assert.match(
      hub,
      new RegExp(`届出順・(?:<!-- -->)?${expected.length}(?:<!-- -->)?人`),
      district,
    );
    assert.match(hub, /<title>[^<]*候補者一覧（届出順）/, district);
    for (const url of Object.values(districtPublicDocuments[district])) {
      assert.ok(hub.includes(`href="${url}"`), `${district}: ${url}`);
    }
  }
  for (const candidate of candidates2026) {
    const pathname = `/candidates/${candidate.id}`;
    const html = await (await render(pathname)).text();
    const documents = districtPublicDocuments[candidate.district];
    for (const url of [
      documents.gazetteUrl,
      documents.candidateListUrl,
      PREFECTURE_CANDIDATE_INFO_URL,
    ]) {
      assert.ok(html.includes(`href="${url}"`), `${pathname}: ${url}`);
    }
    assert.ok(
      html.includes(`href="${districtCandidatesPath(candidate.district)}"`),
      `${pathname}: link to the district's candidate list`,
    );
    const record = filedRecordFor(candidate);
    assert.ok(record, pathname);
    if (record.filedUrl) {
      assert.ok(
        html.includes(`href="${escapeHtml(record.filedUrl)}"`),
        `${pathname}: filed address`,
      );
    } else {
      assert.match(html, /届出なし/, pathname);
    }
    assert.ok(
      html.includes(
        `<title>${nameWithReading(candidate.name, candidate.nameKana)}｜`,
      ),
      `${pathname}: title carries the reading`,
    );
    const structured = [
      ...html.matchAll(
        /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
      ),
    ].map(([, json]) => JSON.parse(json));
    const profile = structured.find((item) => item["@type"] === "ProfilePage");
    assert.ok(profile, `${pathname}: ProfilePage`);
    assert.equal(profile.mainEntity["@type"], "Person", pathname);
    assert.equal(profile.mainEntity.name, candidate.name, pathname);
    const breadcrumbs = structured.find(
      (item) => item["@type"] === "BreadcrumbList",
    );
    assert.ok(breadcrumbs, `${pathname}: breadcrumbs`);
    // オシセン > 茨城県議選2026 > 選挙区 > 氏名
    assert.equal(breadcrumbs.itemListElement.length, 4, pathname);
    assert.deepEqual(
      breadcrumbs.itemListElement.slice(1, 3).map((item) => new URL(item.item).pathname),
      [PREFECTURE_HUB_PATH, electionHubPaths[candidate.district]],
      pathname,
    );
    assert.equal([...html.matchAll(/<h1\b/g)].length, 1, pathname);
    // 写真の横のボタン：本編があれば一覧と同じ「動画を見る」、なければ「動画なし」。
    const hero = html.slice(
      html.indexOf('aria-label="候補者の基本情報"'),
      html.indexOf('id="public-info"'),
    );
    const video = mainVideoFor(candidate.id);
    if (video) {
      assert.match(hero, /動画を見る ↗/, `${pathname}: video button`);
      assert.ok(
        hero.includes(video.youtubeUrl.replace(/&/g, "&amp;").split("?")[0]),
        `${pathname}: video button opens the main video`,
      );
    } else {
      assert.match(hero, /動画なし|動画を見る ↓/, `${pathname}: no main video`);
    }
  }
});

test("the comparison opens from a shared URL in filing order, and every candidate page links to it", async () => {
  const district = districts.find(
    (value) => candidatesInDistrict(value).length >= 2,
  );
  if (!district) return;
  const [first, second] = candidatesInDistrict(district);
  const districtQuestions = sentQuestions.filter(
    (question) => question.scope === "common" || question.scope === district,
  );

  // 後から届け出た人を1人目に選んでも、左右は届出順。
  const shared = comparisonPath({ firstId: second.id, secondId: first.id });
  const html = await (await render(shared)).text();
  // Reactは式の境目にコメントを入れるので、取り除いてから位置を見る。
  const text = html.replaceAll("<!-- -->", "");
  const firstAt = text.indexOf(`${first.filingOrder}. ${first.name}</span></p>`);
  const secondAt = text.indexOf(`${second.filingOrder}. ${second.name}</span></p>`);
  assert.ok(firstAt > 0 && secondAt > firstAt, `${shared}: filing order`);
  for (const question of districtQuestions)
    assert.ok(html.includes(`id="compare-${question.id}"`), question.id);
  assert.match(html, /id="compare-F01"/);
  assert.match(html, /id="compare-video"/);
  assert.match(html, /aria-pressed="true"[^>]*>質問の順<\/button>/);
  assert.match(html, /name="robots" content="noindex/);
  assertNoCandidateFixturesOrScores(html, shared);

  // 「違いが大きい順」でも、質問は1つも欠けない。
  const byDifference = await (
    await render(comparisonPath({
      firstId: first.id,
      secondId: second.id,
      order: "difference",
    }))
  ).text();
  assert.match(byDifference, /aria-pressed="true"[^>]*>違いが大きい順<\/button>/);
  for (const question of districtQuestions)
    assert.ok(byDifference.includes(`id="compare-${question.id}"`), question.id);

  // 候補者ページから来たときは1人だけが入り、相手は自動で選ばない。
  const oneSelected = await (
    await render(comparisonPath({ firstId: first.id }))
  ).text();
  assert.ok(
    oneSelected
      .replaceAll("<!-- -->", "")
      .includes(`${first.name}さんを選んでいます`),
  );
  assert.doesNotMatch(oneSelected, /id="compare-/);

  // 全候補者のページに、同じ文言の入口がある。
  for (const candidate of candidates2026) {
    const page = await (await render(`/candidates/${candidate.id}`)).text();
    assert.ok(
      page.includes(`href="/compare?a=${candidate.id}"`),
      `${candidate.id}: link to the comparison`,
    );
    assert.match(page, />ほかの候補と比べる<\/a>/, candidate.id);
  }
});

test("the all-answers page puts every candidate of one district on each question, in a fixed order", async () => {
  for (const district of districts) {
    const other = districts.find((value) => value !== district);
    const pathname = allAnswersPath(district);
    const response = await render(pathname);
    assert.equal(response.status, 200, pathname);
    const html = await response.text();
    assert.equal([...html.matchAll(/<h1\b/g)].length, 1, pathname);
    assert.match(html, /name="robots" content="noindex/, pathname);
    assertNoCandidateFixturesOrScores(html, pathname);
    // 選んだ選挙区だけが「現在の選挙区」になり、もう一方へのリンクも残る。
    const current = [...html.matchAll(/<a\b[^>]*aria-current="true"[^>]*>/g)]
      .map((match) => match[0])
      .filter((tag) => tag.includes('href="/answers'));
    assert.equal(current.length, 1, `${pathname}: one current district`);
    assert.ok(current[0].includes(`href="${pathname}"`), pathname);
    assert.ok(html.includes(`href="${allAnswersPath(other)}"`), pathname);

    // 質問は共通6問＋その選挙区の2問を、質問番号の順に。別の選挙区の質問は出さない。
    const flow = sentQuestions
      .filter(
        (question) =>
          question.scope === "common" || question.scope === district,
      )
      .sort((a, b) => a.order - b.order);
    let last = -1;
    for (const question of flow) {
      const at = html.indexOf(`id="q-${question.id}"`);
      assert.ok(at > last, `${pathname}: ${question.id} in question order`);
      last = at;
      assert.ok(html.includes(question.text), `${pathname}: ${question.id}`);
    }
    for (const question of sentQuestions.filter(
      (question) => question.scope === other,
    ))
      assert.ok(!html.includes(`id="q-${question.id}"`), question.id);

    // 回答の有無にかかわらず、その選挙区の全員が載る。別の選挙区の人は載らない。
    for (const candidate of candidatesInDistrict(district))
      assert.ok(
        html.includes(`href="/candidates/${candidate.id}"`),
        `${pathname}: ${candidate.id}`,
      );
    for (const candidate of candidatesInDistrict(other))
      assert.ok(
        !html.includes(`href="/candidates/${candidate.id}"`),
        `${pathname}: ${candidate.id} belongs to the other district`,
      );

    // 選挙区ハブからは、選挙区ごとの固定URL（比較表）に入る。
    const hub = await (await render(electionHubPaths[district])).text();
    assert.equal(
      hub.includes(`href="${districtAnswersPaths[district]}"`),
      candidatesInDistrict(district).length > 0 && !isDemoData,
      `${electionHubPaths[district]}: link to ${districtAnswersPaths[district]}`,
    );

    // 固定URLの比較表は、/answers と同じ中身を選挙区名つきの見出しで出す。
    const tablePath = districtAnswersPaths[district];
    const table = await (await render(tablePath)).text();
    assert.equal([...table.matchAll(/<h1\b/g)].length, 1, tablePath);
    assert.match(table, /候補者の政策回答 比較表/, tablePath);
    assertNoCandidateFixturesOrScores(table, tablePath);
    for (const question of flow)
      assert.ok(table.includes(`id="q-${question.id}"`), `${tablePath}: ${question.id}`);
    for (const candidate of candidatesInDistrict(district))
      assert.ok(
        table.includes(`href="/candidates/${candidate.id}"`),
        `${tablePath}: ${candidate.id}`,
      );
    for (const candidate of candidatesInDistrict(other))
      assert.ok(
        !table.includes(`href="/candidates/${candidate.id}"`),
        `${tablePath}: ${candidate.id} belongs to the other district`,
      );
    assert.ok(table.includes(`href="${districtAnswersPaths[other]}"`), tablePath);
  }

  // 選挙区の指定がない・不正なときは、つくば市選挙区から始まる。
  for (const pathname of ["/answers", "/answers?district=nowhere"]) {
    const html = await (await render(pathname)).text();
    for (const question of sentQuestions)
      assert.equal(
        html.includes(`id="q-${question.id}"`),
        question.scope !== "tsuchiura",
        `${pathname}: ${question.id}`,
      );
  }
});

test("old draft-theme pages redirect to the question list", async () => {
  for (const legacy of [
    "/ibaraki-2026/tsukuba/issues/transport",
    "/ibaraki-2026/tsukuba/issues/education",
    "/ibaraki-2026/tsukuba/issues/administration",
  ]) {
    const response = await render(legacy);
    assert.ok(
      response.status === 307 || response.status === 302,
      `${legacy}: ${response.status}`,
    );
    const location = response.headers.get("location") ?? "";
    assert.ok(location.endsWith("/issues"), `${legacy} -> ${location}`);
  }
});

test("both district hubs and the questionnaire reflect the sent version", async () => {
  for (const [hubPath, districtLabel] of [
    ["/ibaraki-2026/tsukuba", "つくば市"],
    ["/ibaraki-2026/tsuchiura", "土浦市"],
  ]) {
    const response = await render(hubPath);
    assert.equal(response.status, 200, hubPath);
    const html = await response.text();
    assert.ok(html.includes(districtLabel), hubPath);
    assert.match(html, /立候補届出順に掲載しています/, hubPath);
    assert.doesNotMatch(html, /収録を進めています|12月4日（告示日）以降/, hubPath);
    assert.match(html, /候補者送付版（2026年10月30日）/, hubPath);
    assert.doesNotMatch(html, /Podcast/, hubPath);
    assert.ok(html.includes('href="/q/p01"'), hubPath);
    assertNoCandidateFixturesOrScores(html, hubPath);
    assert.equal([...html.matchAll(/<h1\b/g)].length, 1, hubPath);
  }
  const diagnosis = await (await render("/diagnosis")).text();
  assert.match(diagnosis, /7段階（候補者と同じ）/);
  assert.match(diagnosis, /候補者にも同じ質問をしています。候補者の回答は、質問ごとに届出順で並べています。/);
  assert.doesNotMatch(diagnosis, /12月4日から/);
  assert.doesNotMatch(diagnosis, /全8問は確認中の草案です/);
  const register = await (await render("/policy-register")).text();
  assert.match(register, /候補者送付版（2026年10月30日）/);
  for (const question of sentQuestions) {
    assert.ok(register.includes(`id="${question.id}"`), question.id);
    assert.ok(register.includes(question.text), question.id);
  }
  assert.doesNotMatch(register, /question-ledger-2026-09-18-v1/);
});

test("demo fixture data is unmistakably labeled, or absent in normal operation", async () => {
  if (isDemoData) {
    // デモ表示中：全ページ上部にバナー、架空の候補者ページは noindex。
    for (const pathname of ["/", "/candidates", "/q/p01", "/talk", "/results"]) {
      const html = await (await render(pathname)).text();
      assert.ok(html.includes(DEMO_DATA_BANNER_TEXT), `${pathname}: demo banner`);
    }
    const candidateIds = candidates2026.map((candidate) => candidate.id);
    assert.ok(candidateIds.length > 0);
    for (const id of candidateIds) {
      const html = await (await render(`/candidates/${id}`)).text();
      assert.ok(html.includes(DEMO_DATA_BANNER_TEXT), `${id}: demo banner`);
      assert.match(
        html,
        /<meta name="robots" content="noindex, follow"\s*\/?\s*>/,
        `${id}: fictional pages stay out of search`,
      );
    }
  } else {
    for (const pathname of ["/", "/candidates", "/q/p01", "/talk"]) {
      const html = await (await render(pathname)).text();
      assert.ok(
        !html.includes(DEMO_DATA_BANNER_TEXT),
        `${pathname}: no demo banner in normal operation`,
      );
    }
  }
});

test("Sites serves a crawlable robots file and a sitemap that excludes personal tools and unpublished candidates", async () => {
  const publicOrigin = new URL(
    process.env.SITE_URL || "https://www.oshisen.com",
  ).origin;
  const robots = await render("/robots.txt");
  assert.equal(robots.status, 200);
  assert.match(robots.headers.get("content-type"), /text\/plain/);
  const robotsText = await robots.text();
  assert.match(robotsText, /^User-Agent: \*$/m);
  assert.match(robotsText, /^Allow: \/$/m);
  assert.doesNotMatch(robotsText, /^Disallow:\s*\//m);
  assert.ok(robotsText.includes(`Sitemap: ${publicOrigin}/sitemap.xml`));

  const sitemap = await render("/sitemap.xml");
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.headers.get("content-type"), /xml/);
  const xml = await sitemap.text();
  assert.match(
    xml,
    /<urlset\b[^>]*xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9"/,
  );
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (match) => match[1],
  );
  // 実データの候補者を掲載しているあいだは、候補者一覧と候補者ページも検索に載せる。
  // 架空データ（デモ）・0人のあいだは載せない。
  const candidatesIndexable = hasPublishedCandidates && !isDemoData;
  const expectedPaths = [
    ...publicPagePaths,
    ...sentQuestions.map((question) => questionPath(question)),
    ...(candidatesIndexable
      ? [
          "/candidates",
          ...districts.map((district) => districtAnswersPaths[district]),
          ...candidates2026.map((candidate) => `/candidates/${candidate.id}`),
        ]
      : []),
  ];
  assert.equal(urls.length, new Set(urls).size, "no duplicate sitemap URLs");
  assert.deepEqual(
    [...urls].sort(),
    expectedPaths
      .map((pathname) => new URL(pathname, publicOrigin).href)
      .sort(),
  );

  for (const pathname of [
    ...(candidatesIndexable ? [] : ["/candidates"]),
    "/compare",
    "/answers",
    "/diagnosis",
    "/questions",
    "/results",
    "/saved",
    "/interests",
    "/research",
  ]) {
    const response = await render(pathname);
    assert.equal(response.status, 200, pathname);
    assert.match(
      await response.text(),
      /<meta name="robots" content="noindex, follow"\s*\/?\s*>/,
      pathname,
    );
    assert.ok(!urls.includes(new URL(pathname, publicOrigin).href), pathname);
  }
});

test("Sites renders election guides with readable content, breadcrumbs and crawlable links", async () => {
  const guidePaths = [
    "/guides/high-school-election",
    "/tsukuba/elections",
    "/tsuchiura/elections",
  ];
  const expectedKeyword = [/高校生/, /つくば市/, /土浦市/];
  const publicOrigin = new URL(
    process.env.SITE_URL || "https://www.oshisen.com",
  ).origin;
  const home = await (await render("/")).text();
  const homeMain = home.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? "";
  const homeLinks = [
    ...homeMain.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/g),
  ].map(([, href]) => href);

  for (const [index, pathname] of guidePaths.entries()) {
    assert.ok(
      homeLinks.includes(pathname),
      `${pathname}: linked from home content`,
    );
    const response = await render(pathname);
    assert.equal(response.status, 200, pathname);
    const html = await response.text();
    const main = html
      .match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]
      ?.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
    assert.ok(main, pathname);
    const text = main.replace(/<[^>]+>/g, " ");
    assert.match(text, expectedKeyword[index], pathname);
    assert.match(text, /投票/, pathname);
    assert.equal([...main.matchAll(/<h1\b/g)].length, 1, pathname);
    assertNoCandidateFixturesOrScores(html, pathname);
    const anchors = [...main.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/g)].map(
      ([, href]) => href,
    );
    assert.ok(
      anchors.some((href) => guidePaths.includes(href) && href !== pathname),
      `${pathname}: related guide`,
    );
    assert.ok(
      anchors.some((href) => href.startsWith("/ibaraki-2026/")),
      `${pathname}: election hub`,
    );
    assert.ok(
      anchors.some((href) =>
        /^https:\/\/[^/]+(?:\.go\.jp|\.lg\.jp|\.pref\.[a-z]+\.jp)\//.test(href),
      ),
      `${pathname}: official source`,
    );
    const canonical = html.match(
      /<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/,
    );
    assert.equal(canonical?.[1], `${publicOrigin}${pathname}`, pathname);
    const structuredData = [
      ...html.matchAll(
        /<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g,
      ),
    ].map(([, json]) => JSON.parse(json));
    const breadcrumb = structuredData.find(
      (item) => item["@type"] === "BreadcrumbList",
    );
    assert.ok(breadcrumb, pathname);
    assert.equal(
      breadcrumb.itemListElement.at(-1).item,
      `${publicOrigin}${pathname}`,
      pathname,
    );
  }
});

test("research preparation and interview pages stay transparent about recording", async () => {
  const stories = await (await render("/stories")).text();
  assert.match(stories, /取材・掲載の状況/);
  assert.match(stories, /動画は立候補届出順に掲載しています/);
  assert.doesNotMatch(stories, /収録を進めています|準備状況/);
  assert.match(stories, /仮の発言は掲載しません/);
  assert.match(stories, /共通11問/);
  assert.doesNotMatch(stories, /共通20問/);
  assert.doesNotMatch(stories, /Podcast/);
  for (let index = 1; index <= 6; index++) {
    assert.ok(stories.includes(`id="H0${index}"`));
  }
  assert.doesNotMatch(stories, /<iframe/);
  const talk = await (await render("/talk")).text();
  assert.match(talk, /オシセン！トーク/);
  assert.match(talk, /選挙区ごとの立候補届出順に並べています/);
  // 対談動画はサイトに埋め込まない（YouTubeを別タブで開く）。動画がない枠は「動画なし」。
  if (hasPublishedCandidates) assert.match(talk, /動画なし|↗/);
  assert.doesNotMatch(talk, /公開準備中|12月4日/);
  assert.doesNotMatch(talk, /<iframe/);
});

test("former demo candidates and unknown pages return genuine 404 responses", async () => {
  for (const pathname of [
    "/candidates/sato-misaki",
    "/candidates/takahashi-ken",
    "/candidates/tanaka-aya",
    "/candidates/yamada-taro",
    "/candidates/not-a-candidate",
    "/q/p99",
    "/q/not-a-question",
    "/page-does-not-exist",
  ]) {
    const response = await render(pathname);
    assert.equal(response.status, 404, pathname);
    const html = await response.text();
    assert.match(html, /ページが見つかりません/, pathname);
    assertNoCandidateFixturesOrScores(html, pathname);
  }
});

test("operator profiles and self-reported Q&A render on Sites without client-side state", async () => {
  const html = await (await render("/about")).text();
  for (const id of [
    "team",
    "team-qa",
    "team-oya",
    "team-takeuchi",
    "our-idea",
    "operations",
  ]) {
    assert.ok(html.includes(`id="${id}"`), id);
  }
  for (const text of [
    "大屋諒",
    "竹内琉瑛",
    "クレイジーネゴシエーター",
    "政策提言立案",
    "サッカー観戦、ランニング",
    "見習い科学哲学者",
    "本と論文を読む",
    "認知科学、AI開発、日本古代史探究",
    "安心マップ 代表",
    "自分の感覚。違和感を感じたらそこには間違いが存在している。",
    "対大人の圧倒的なネゴシエーションのスキル。彼でなければオシセンは成立しなかっただろう。",
    "S高等学校 2年",
    "茨城frogs 7期生（テーマ：20代の投票率向上）",
    "茨城県立土浦第一高等学校",
    "書籍『放課後の哲学』（あっぷる出版社）執筆者の一人",
    "TOKYO STARTUP GATEWAY 2026 W受賞",
    "日本科学協会サイエンスメンタープログラム採択",
  ]) {
    assert.ok(html.includes(text), text);
  }
  for (const nickname of ["Ryo", "Louis"]) {
    assert.ok(!html.includes(nickname), `nickname ${nickname} should not be shown`);
  }
  for (const member of ["oya", "takeuchi"]) {
    assert.ok(html.includes(`src="/team/${member}.jpg"`));
    assert.ok(html.includes(`href="/team/${member}.jpg"`));
  }
  assert.match(html, /<details\b/);
  assert.match(html, /もう少し深く、聞いてみる/);
  assert.match(html, /本人の回答を準備中/);
  assert.match(html, /立候補届出順に掲載しています/);
  assert.doesNotMatch(html, /インタビュー収録を進めています/);
  assert.doesNotMatch(html, /運営主体・責任者<\/dt>\s*<dd>未確定/);
  const home = await (await render("/")).text();
  assert.match(home, /href="\/about#team"/);
});

test("production navigation does not import the side-effect-only browser bootstrap", async () => {
  const clientRoot = new URL("../dist/client/", import.meta.url);
  const manifest = JSON.parse(
    await readFile(
      new URL("vinext-client-entry-manifest.json", clientRoot),
      "utf8",
    ),
  );
  const chunkDirectory = path.posix.dirname(manifest.appBrowserEntry);
  const files = await readdir(new URL(`${chunkDirectory}/`, clientRoot));
  let dynamicImports = 0;
  for (const filename of files.filter((name) => name.endsWith(".js"))) {
    const source = await readFile(
      new URL(`${chunkDirectory}/${filename}`, clientRoot),
      "utf8",
    );
    for (const match of source.matchAll(
      /\bimport\(\s*(["'`])([^"'`]+)\1\s*\)/g,
    )) {
      if (!match[2].startsWith(".")) continue;
      dynamicImports++;
      const target = path.posix.normalize(
        path.posix.join(chunkDirectory, match[2]),
      );
      assert.notEqual(
        target,
        manifest.appBrowserEntry,
        `${filename} dynamically imports the bootstrap instead of a runtime module; helper exports may be lost`,
      );
    }
  }
  assert.ok(dynamicImports > 0, "validate real production dynamic imports");
});

test("official social and contact links render on Sites with no obsolete closed-contact notice", async () => {
  for (const path of ["/", "/about", "/privacy", "/method", "/sources"]) {
    const html = await (await render(path)).text();
    for (const href of [
      "https://www.instagram.com/oshisen.official/",
      "https://x.com/OshisenOfficial",
      "https://www.youtube.com/@%E3%82%AA%E3%82%B7%E3%82%BB%E3%83%B3%E5%85%AC%E5%BC%8F%E3%83%81%E3%83%A3%E3%83%B3%E3%83%8D%E3%83%AB",
      "mailto:info@oshisen.com",
    ]) {
      assert.ok(html.includes(`href="${href}"`), `${path}: ${href}`);
    }
    assert.doesNotMatch(html, /[?&]stkn=/, path);
    assert.doesNotMatch(
      html,
      /受付先はありません|受付先は設置していません|問い合わせ・訂正窓口の案内は準備中/,
      path,
    );
  }
  const about = await (await render("/about")).text();
  assert.match(about, /id="contact"/);
  assert.match(about, /アドレスをコピー/);
  assert.match(about, /メールアプリが開かない場合/);
  const home = await (await render("/")).text();
  assert.match(home, /@オシセン公式チャンネル/);
});

test("every page names the responsible adult and the contact, and the policy pages match", async () => {
  const text = (html) =>
    html
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "")
      .replace(/<!-- -->/g, "")
      .replace(/<[^>]+>/g, "");
  // 質問に答える画面（/questions）だけはフッターがない。
  for (const path of [
    "/",
    "/candidates",
    `/candidates/${candidates2026[0]?.id ?? "none"}`,
    "/ibaraki-2026/tsukuba",
    "/q/p01",
    "/talk",
    "/about",
    "/neutrality",
    "/privacy",
    "/sources",
  ]) {
    if (path.endsWith("/none")) continue;
    const html = await (await render(path)).text();
    const footer = text(html.slice(html.indexOf('class="site-footer"')));
    assert.ok(footer.includes(operationsStatement), `${path}: statement`);
    assert.ok(
      footer.includes(`運営責任者：${responsibleAdult.name}`),
      `${path}: responsible adult`,
    );
    assert.ok(footer.includes("info@oshisen.com"), `${path}: contact`);
    // 責任の所在だけを書く。成人がいることで適法になる、とは書かない。
    assert.doesNotMatch(
      text(html),
      /法的に問題(?:は)?(?:ありません|ない)|適法です|違法ではありません/,
      path,
    );
  }
  const about = text(await (await render("/about")).text());
  assert.ok(about.includes(responsibleAdult.title), "about: title");
  assert.ok(about.includes(`担当：${responsibleAdultDuties}`), "about: duties");
  assert.match(about, /法人格はありません/);
  assert.doesNotMatch(about, /名称等は未掲載/);
  const neutrality = text(await (await render("/neutrality")).text());
  assert.ok(neutrality.includes(`運営責任者（成人）は${responsibleAdult.name}`));
  const privacy = text(await (await render("/privacy")).text());
  assert.ok(privacy.includes(responsibleAdult.name));
  assert.doesNotMatch(privacy, /管理責任者の案内は準備中/);
});

test("candidate message feature stays hidden until reception is opened", async () => {
  const candidate = candidates2026[0];
  if (!candidate) return;
  const form = await render(`/candidates/${candidate.id}/message?from=profile`);
  const rules = await render("/message-rules");
  const profile = await (await render(`/candidates/${candidate.id}`)).text();
  const privacy = await (await render("/privacy")).text();
  const post = await worker.fetch(
    new Request("http://localhost/api/messages", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        candidateId: candidate.id,
        body: "公開前に送ってみるテストのメッセージです。",
        agree: true,
      }),
    }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
  // 管理者を登録していない環境では、管理画面そのものを出さない。
  assert.equal((await render("/admin/messages")).status, 404);
  assert.equal((await render("/admin/messages/login")).status, 404);
  if (!isMessageReceptionOpen) {
    assert.equal(form.status, 404);
    assert.equal(rules.status, 404);
    assert.equal(post.status, 404);
    assert.doesNotMatch(profile, /メッセージを送る/);
    assert.doesNotMatch(privacy, /id="messages"/);
    return;
  }
  // 受付を始めたあと：全候補者のページに同じボタンが出て、フォームは検索に載せない。
  assert.equal(form.status, 200);
  assert.equal(rules.status, 200);
  assert.match(privacy, /id="messages"/);
  for (const entry of candidates2026) {
    const html = await (await render(`/candidates/${entry.id}`)).text();
    assert.ok(
      html.includes(`href="/candidates/${entry.id}/message?from=profile"`),
      entry.id,
    );
  }
  assert.match(await form.text(), /<meta name="robots" content="noindex, follow"/);
});

test("election fact pages open with the verified facts, an FAQ that matches its structured data, and their sources", async () => {
  const visibleText = (html) =>
    html
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "")
      .replace(/<!-- -->/g, "")
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&");
  const structured = (html) =>
    [
      ...html.matchAll(
        /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
      ),
    ].map(([, json]) => JSON.parse(json));
  const count = (district) =>
    isDemoData ? 0 : candidatesInDistrict(district).length;
  const pages = [
    [PREFECTURE_HUB_PATH, prefectureHubFaq],
    [VOTEMATCH_PATH, votematchFaq],
    ...districts.flatMap((district) => [
      [electionHubPaths[district], districtHubFaq(district, count(district))],
      [votingGuidePaths[district], votingGuideFaq(district)],
      [electionResultsPaths[district], resultsFaq(district, count(district))],
    ]),
  ];
  for (const [pathname, faq] of pages) {
    const response = await render(pathname);
    assert.equal(response.status, 200, pathname);
    const html = await response.text();
    const text = visibleText(html);
    assert.equal([...html.matchAll(/<h1\b/g)].length, 1, pathname);
    assertNoCandidateFixturesOrScores(html, pathname);
    // 見えている質問・答えと、構造化データの質問・答えが同じ。
    const data = structured(html);
    const faqPage = data.find((item) => item["@type"] === "FAQPage");
    assert.ok(faqPage, `${pathname}: FAQPage`);
    assert.ok(faq.length >= 3, `${pathname}: at least three questions`);
    assert.deepEqual(
      faqPage.mainEntity.map((item) => [item.name, item.acceptedAnswer.text]),
      faq.map((item) => [item.question, item.answer]),
      pathname,
    );
    for (const item of faq) {
      assert.ok(text.includes(item.question), `${pathname}: ${item.question}`);
      assert.ok(text.includes(item.answer), `${pathname}: ${item.question} の答え`);
    }
    // 見えている確認日と dateModified が同じ値。
    const webPage = data.find((item) => item["@type"] === "WebPage");
    assert.ok(webPage, `${pathname}: WebPage`);
    assert.ok(
      new RegExp(`<time datetime="${webPage.dateModified}["T]`, "i").test(html),
      `${pathname}: visible date matches dateModified`,
    );
    assert.match(text, /出典・確認日/, pathname);
    assert.match(html, /href="https:\/\/www\.pref\.ibaraki\.jp\//, pathname);
    // 運営主体は全ページ共通で1回だけ。
    assert.equal(
      data.filter((item) => item["@type"] === "Organization").length,
      1,
      `${pathname}: one Organization`,
    );
    const breadcrumbs = data.find((item) => item["@type"] === "BreadcrumbList");
    assert.ok(breadcrumbs, `${pathname}: breadcrumbs`);
    assert.equal(
      new URL(breadcrumbs.itemListElement.at(-1).item).pathname,
      pathname,
      pathname,
    );
  }

  const prefecture = visibleText(await (await render(PREFECTURE_HUB_PATH)).text());
  assert.match(prefecture, /2026年12月13日（日）投開票/);
  assert.ok(prefecture.includes(`定数は${prefectureFacts.seats}（${prefectureFacts.districtCount}選挙区）`));
  // 県の資料で確かめられていない数字（立候補者の総数）は書かない。
  assert.doesNotMatch(prefecture, /99人/);

  for (const district of districts) {
    const facts = districtElectionFacts[district];
    const hub = visibleText(await (await render(electionHubPaths[district])).text());
    assert.match(hub, /2026年12月13日（日）投開票/, district);
    if (count(district) > 0)
      assert.ok(
        hub.includes(
          `定数${facts.seats}に、${count(district)}人が${isArchive ? "立候補しました" : "立候補しています"}`,
        ),
        district,
      );
    if (isArchive) assert.match(hub, /12月13日に投票が終わりました。/, district);
    const guideHtml = await (await render(votingGuidePaths[district])).text();
    const guide = visibleText(guideHtml);
    for (const site of facts.earlyVotingSites) {
      assert.ok(guide.includes(site.place), `${district}: ${site.place}`);
      assert.ok(guide.includes(site.hours), `${district}: ${site.hours}`);
    }
    assert.ok(guide.includes(facts.votingHours), district);
    for (const notice of facts.notices)
      assert.ok(guide.includes(notice.title), `${district}: ${notice.title}`);
    assert.ok(guideHtml.includes(`href="${facts.noticeUrl}"`), district);

    // 開票結果は、lib/election-results.ts に入力した状況のとおりに出る。
    // 開票前は、得票数・当選の表示を出さない。全員が届出順に「開票前」。
    const resultsHtml = await (await render(electionResultsPaths[district])).text();
    const results = visibleText(resultsHtml);
    const entered = isDemoData ? { status: "before" } : districtResults[district];
    // アーカイブでは確定値だけを載せる。確定の入力がまだなら、数字を出さず「確定結果を確認中」。
    const pending =
      isArchive && entered.status !== "final" && !isCountComplete(entered);
    assert.ok(
      results.includes(
        `現在の状況：${pending ? RESULTS_PENDING_LABEL : isDemoData ? "開票前" : resultsStatusLabel(entered)}`,
      ),
      district,
    );
    // 「落選」とは書かない（当選者以外の結果の欄は空欄）。
    assert.doesNotMatch(results, /落選/, district);
    if (pending || entered.status === "before") {
      assert.doesNotMatch(results, /\d票|開票中/, district);
      assert.ok(results.includes(facts.counting.place), district);
    } else {
      // 全員の得票数が、入力したとおりに出る。当選の印は入力した人数だけ。
      for (const candidate of candidatesInDistrict(district))
        assert.ok(
          results.includes(votesLabel(entered.votes[candidate.id])),
          `${district}: ${candidate.id} の得票数`,
        );
      assert.ok(resultsHtml.includes(`href="${entered.sourceUrl}"`), district);
      const table = resultsHtml.slice(
        resultsHtml.indexOf("<tbody"),
        resultsHtml.indexOf("</tbody>"),
      );
      assert.equal(
        (visibleText(table).match(/当選/g) ?? []).length,
        entered.elected.length,
        `${district}: 当選の印の数`,
      );
      if (entered.status === "final") {
        assert.equal(entered.elected.length, facts.seats, district);
        assert.doesNotMatch(visibleText(table), /開票中|開票前/, district);
      } else {
        // 途中経過・開票速報では、落選と書かない。「確定」とも書かない。
        assert.doesNotMatch(visibleText(table), /落選/, district);
        assert.doesNotMatch(results, /現在の状況：確定/, district);
        // 開票率100％の開票速報は、当選の印を定数の人数だけ付ける。
        if (isCountComplete(entered)) {
          assert.equal(entered.elected.length, facts.seats, district);
          assert.doesNotMatch(visibleText(table), /開票中|開票前/, district);
        }
      }
    }
    assert.deepEqual(
      [...resultsHtml.matchAll(/href="\/candidates\/([a-z]+-\d+)"/g)].map(
        ([, id]) => id,
      ),
      (isDemoData ? [] : candidatesInDistrict(district)).map(
        (candidate) => candidate.id,
      ),
      `${district}: results list everyone in filing order`,
    );
  }

  // ボートマッチの入口は、点数を出さないことを明記し、質問に答える画面へ進める。
  const votematchHtml = await (await render(VOTEMATCH_PATH)).text();
  const votematch = visibleText(votematchHtml);
  assert.match(votematch, /茨城県議選2026 ボートマッチ/);
  assert.match(votematch, /一致度の点数・順位・おすすめは出しません/);
  assert.ok(votematchHtml.includes('href="/diagnosis"'));
  for (const question of sentQuestions)
    assert.ok(votematchHtml.includes(`href="${questionPath(question)}"`), question.id);
});

test("archive pages: the records index, the election record and the region pages follow the archive spec v1.2", async () => {
  const text = (html) =>
    html
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "")
      .replace(/<!-- -->/g, "")
      .replace(/<[^>]+>/g, "");
  const candidateLinks = (html) =>
    [...html.matchAll(/href="\/candidates\/([a-z]+-\d+)"/g)].map(([, id]) => id);
  const mainOf = (html) =>
    html.slice(html.indexOf("<main"), html.indexOf("</main>"));

  // これまでの記録：終わった選挙のカードが記録ページを開く。候補者の名前・当落は出さない。帯は出さない。
  const indexHtml = await (await render("/archive")).text();
  const index = text(mainOf(indexHtml));
  assert.match(index, /オシセンのこれまでの記録/);
  assert.match(index, /記録の残し方/);
  for (const election of archivedElections()) {
    assert.ok(indexHtml.includes(`href="/${election.id}/archive"`), election.id);
    assert.ok(index.includes(election.name), election.id);
  }
  for (const election of upcomingElections())
    assert.ok(index.includes(election.name), election.id);
  assert.deepEqual(candidateLinks(indexHtml), []);
  assert.doesNotMatch(index, /当選|落選/);
  for (const candidate of candidates2026)
    assert.ok(!index.includes(candidate.name), candidate.id);
  assert.doesNotMatch(indexHtml, /12\/13 投票終了/);

  // 選挙ごとの記録：全員を届出順に1回ずつ。当選の印・候補者別の数字は出さない。
  const recordHtml = await (await render("/ibaraki-2026/archive")).text();
  const record = text(mainOf(recordHtml));
  assert.match(record, /2026 茨城県議選/);
  assert.match(record, /オシセンの記録/);
  assert.match(record, /集計中（12月18日頃に掲載）/);
  assert.deepEqual(
    candidateLinks(mainOf(recordHtml)),
    isDemoData ? [] : candidates2026.map((candidate) => candidate.id),
  );
  assert.doesNotMatch(record, /落選|\d票|再生回数|閲覧数/);
  assert.doesNotMatch(
    record.replace(/当選者と得票数は、開票結果のページに/g, ""),
    /当選/,
  );
  assert.ok(recordHtml.includes('href="/archive"'));
  for (const district of districts)
    assert.ok(recordHtml.includes(`href="${electionResultsPaths[district]}"`), district);

  // 地域ページ：候補者・立候補予定者の情報は載せない。帯は出さない。
  for (const district of districts) {
    const regionHtml = await (await render(`/${district}`)).text();
    const region = text(mainOf(regionHtml));
    assert.match(region, /の選挙/, district);
    assert.deepEqual(candidateLinks(mainOf(regionHtml)), [], district);
    for (const candidate of candidates2026)
      assert.ok(!region.includes(candidate.name), `${district}: ${candidate.id}`);
    assert.ok(regionHtml.includes(`href="${electionHubPaths[district]}"`), district);
    assert.ok(regionHtml.includes(`href="${votingGuidePaths[district]}"`), district);
    assert.doesNotMatch(regionHtml, /12\/13 投票終了/, district);
  }

  if (!isArchive) return;
  // アーカイブ帯は、これまでの記録と地域ページを除く全ページに出て、選挙の記録ページを開く。
  for (const path of ["/", "/candidates", "/talk", "/about", "/ibaraki-2026/tsukuba/results"]) {
    const html = await (await render(path)).text();
    assert.match(html, /12\/13 投票終了/, path);
    assert.ok(html.includes('href="/ibaraki-2026/archive"'), path);
  }
  // 候補者ページ：全員に「この選挙区の開票結果 →」。当選の印は付けない。
  for (const candidate of isDemoData ? [] : candidates2026) {
    const html = await (await render(`/candidates/${candidate.id}`)).text();
    assert.ok(
      html.includes(`href="${electionResultsPaths[candidate.district]}"`),
      candidate.id,
    );
    assert.match(html, /この選挙区の開票結果/, candidate.id);
    assert.match(html, /回答は2026年12月の選挙の時点のものです。/, candidate.id);
    assert.doesNotMatch(text(mainOf(html)), /当選|落選/, candidate.id);
  }
});
