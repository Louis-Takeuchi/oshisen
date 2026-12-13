import {
  districtLabels,
  districtNames,
  electionHubPaths,
  type District,
} from "./election2026.ts";
import {
  VOTEMATCH_PATH,
  districtAnswersPaths,
  districtElectionFacts,
  electionResultsPaths,
  electionSchedule,
  officialElectionLinks,
  prefectureDistricts,
  prefectureFacts,
  votingGuidePaths,
} from "./election-facts.ts";
import { districtResults, isCountComplete } from "./election-results.ts";
import { isArchive } from "./site-phase.ts";

/**
 * 各ページの「よくある質問」。
 *
 * - 質問文は、検索で実際に使われる言い方に寄せる。
 * - 答えは1〜2文で事実を言い切り、くわしい内容は公式ページへのリンクに任せる。
 * - 答えに書く日付・時刻・場所・人数は、lib/election-facts.ts の値（公式発表を確認済み）だけを使う。
 * - 答えの文は、画面と構造化データ（FAQPage）に同じものを出す。
 */
export interface FaqLink {
  readonly label: string;
  readonly href: string;
}

export interface FaqItem {
  readonly question: string;
  readonly answer: string;
  readonly links?: readonly FaqLink[];
}

/** 市ごとに、検索でよく名前の出る期日前投票所（会場の表から1つ）。 */
const featuredEarlyVotingSite: Record<District, string> = {
  tsukuba: "イーアスつくば",
  tsuchiura: "イオンモール土浦",
};

function earlyVotingSiteFaq(district: District): FaqItem {
  const facts = districtElectionFacts[district];
  const keyword = featuredEarlyVotingSite[district];
  const site = facts.earlyVotingSites.find((item) =>
    item.place.startsWith(keyword),
  );
  if (!site) throw new Error(`${keyword} が期日前投票所の表にありません`);
  return {
    question: `期日前投票は${keyword}でできますか？`,
    answer: `できます。${site.place}の期日前投票所は、${site.period ?? electionSchedule.earlyVotingLabel}の${site.hours}です。${districtNames[district]}の期日前投票所は全部で${facts.earlyVotingSites.length}か所あります。`,
    links: [{ label: facts.earlyVotingTitle, href: facts.earlyVotingUrl }],
  };
}

function countingFaq(district: District): FaqItem {
  const facts = districtElectionFacts[district];
  return {
    question: `${districtLabels[district]}の開票は、いつ、どこで行われますか？`,
    answer: `${facts.counting.startsAtLabel}、${facts.counting.place}で行われます。結果は、選挙管理委員会の発表を確かめてからオシセンにも載せます。`,
    links: [
      {
        label: `${districtLabels[district]}の開票結果のページ`,
        href: electionResultsPaths[district],
      },
      {
        label: "茨城県「投開票速報」",
        href: officialElectionLinks.prefectureReturns,
      },
    ],
  };
}

/** 投票ガイド（/tsukuba/elections・/tsuchiura/elections）。 */
export function votingGuideFaq(district: District): readonly FaqItem[] {
  const facts = districtElectionFacts[district];
  const city = districtNames[district];
  return [
    earlyVotingSiteFaq(district),
    {
      question: `${city}の投票は何時までですか？`,
      answer: `投票日の12月13日（日）は、${facts.votingHours}です。期日前投票（${electionSchedule.earlyVotingLabel}）は、会場によって時間が違います。`,
      links: [{ label: facts.noticeTitle, href: facts.noticeUrl }],
    },
    {
      question: `${facts.ticketName}がなくても投票できますか？`,
      answer: facts.withoutTicket,
      links: [{ label: facts.noticeTitle, href: facts.noticeUrl }],
    },
    {
      question: "何年生まれの人から投票できますか？",
      answer: `今回の茨城県議選で投票できるのは、${facts.eligibility}`,
      links: [
        { label: facts.noticeTitle, href: facts.noticeUrl },
        { label: "高校生と選挙のガイド", href: "/guides/high-school-election" },
      ],
    },
    {
      question: `最近${city}に引っ越してきました。投票できますか？`,
      answer: facts.movedRecently,
      links: [{ label: facts.noticeTitle, href: facts.noticeUrl }],
    },
    countingFaq(district),
  ];
}

/** 選挙区ハブ（/ibaraki-2026/tsukuba・/ibaraki-2026/tsuchiura）。 */
export function districtHubFaq(
  district: District,
  candidateCount: number,
): readonly FaqItem[] {
  const facts = districtElectionFacts[district];
  const label = districtLabels[district];
  const city = districtNames[district];
  return [
    {
      question: `2026年茨城県議会議員選挙・${label}の投票日はいつですか？`,
      answer: `投票日は${electionSchedule.votingDateLabel}で、その日のうちに開票されます。告示は${electionSchedule.noticeDateLabel}、期日前投票は${electionSchedule.earlyVotingLabel}です。`,
      links: [
        { label: `${city}の投票ガイド`, href: votingGuidePaths[district] },
        {
          label: "茨城県「茨城県議会議員一般選挙に関する各種情報」",
          href: officialElectionLinks.prefectureElection,
        },
      ],
    },
    {
      question: `${label}の定数と候補者の人数は？`,
      answer:
        candidateCount > 0
          ? `定数は${facts.seats}で、${candidateCount}人が立候補しています。このページに、立候補届出順で全員を載せています。`
          : `定数は${facts.seats}です。`,
      links: [
        {
          label: "茨城県「茨城県議会議員一般選挙の概要」（PDF）",
          href: officialElectionLinks.prefectureOverview,
        },
      ],
    },
    {
      question: `${label}の候補者の政策は、どこで比べられますか？`,
      answer: `オシセンでは、候補者全員に同じ8問（共通6問＋${city}の2問）を送り、7段階の回答と理由を載せています。比較表で全員の回答を1問ずつ見比べたり、自分も同じ質問に答えて位置を重ねたりできます。`,
      links: [
        { label: `${label}の回答 比較表`, href: districtAnswersPaths[district] },
        { label: "茨城県議選2026 ボートマッチ", href: VOTEMATCH_PATH },
      ],
    },
    countingFaq(district),
  ];
}

/** ボートマッチの入口（/ibaraki-2026/votematch）。 */
export const votematchFaq: readonly FaqItem[] = [
  {
    question: "茨城県議選（県議会議員選挙）のボートマッチはありますか？",
    answer:
      "オシセンが、2026年茨城県議会議員選挙のつくば市選挙区・土浦市選挙区を対象に公開しています。候補者に送ったものと同じ8問に7段階で答えると、候補者全員の回答と1問ずつ見比べられます。",
  },
  {
    question: "質問は何問ですか？",
    answer:
      "8問です。2つの選挙区に共通の6問と、選んだ選挙区（つくば市または土浦市）の2問でできています。迷った質問は、保留やスキップができます。",
    links: [{ label: "政策の質問一覧", href: "/issues" }],
  },
  {
    question: "結果に、一致度の点数やおすすめの候補者は出ますか？",
    answer:
      "出ません。オシセンは、候補者ごとの点数・順位・おすすめを作らず、1問ずつ、自分の回答と候補者全員の回答・理由を並べて見せます。候補者の並びは、いつも立候補届出順です。",
    links: [
      { label: "回答・比較の仕組み", href: "/method" },
      { label: "中立性ポリシー", href: "/neutrality" },
    ],
  },
  {
    question: "自分の回答は保存・送信されますか？",
    answer:
      "回答は、お使いのブラウザのタブの中だけで扱います。オシセンのサーバーには送りません。",
    links: [{ label: "プライバシー", href: "/privacy" }],
  },
  {
    question: "つくば市・土浦市以外の選挙区でも使えますか？",
    answer:
      "候補者の回答を載せているのは、つくば市選挙区と土浦市選挙区だけです。ほかの選挙区の人も共通の6問には答えられますが、候補者の情報は茨城県選挙管理委員会のページで確かめてください。",
    links: [
      {
        label: "茨城県「茨城県議会議員一般選挙に関する各種情報」",
        href: officialElectionLinks.prefectureElection,
      },
    ],
  },
];

/** 開票結果のページ（/ibaraki-2026/<選挙区>/results）。 */
export function resultsFaq(
  district: District,
  candidateCount: number,
): readonly FaqItem[] {
  const facts = districtElectionFacts[district];
  const label = districtLabels[district];
  // 開票の状況で、言い方だけを変える（質問の数と順は同じ）。
  const entered = candidateCount > 0 ? districtResults[district].status : "before";
  const complete = candidateCount > 0 && isCountComplete(districtResults[district]);
  // アーカイブでは、開票が終わった数字だけを載せる。その入力がまだなら「確認中」の答えにする。
  const status = isArchive && entered !== "final" && !complete ? "pending" : entered;
  const when: FaqItem =
    status === "pending"
      ? {
          question: `${label}の開票結果は、いつ分かりますか？`,
          answer: `開票は${facts.counting.startsAtLabel}、${facts.counting.place}で行われました。オシセンは、選挙管理委員会の確定の発表を確かめてから、このページに載せます。途中経過の数字は載せません。`,
          links: [{ label: facts.noticeTitle, href: facts.noticeUrl }],
        }
      : status === "final"
      ? {
          question: `${label}の開票結果は、確定しましたか？`,
          answer: `確定しました。開票は${facts.counting.startsAtLabel}、${facts.counting.place}で行われました。オシセンは、選挙管理委員会の確定の発表を確かめて、候補者全員の得票数をこのページに載せています。`,
          links: [{ label: facts.noticeTitle, href: facts.noticeUrl }],
        }
      : complete
        ? {
            question: `${label}の開票結果は、確定しましたか？`,
            answer: `開票は${facts.counting.startsAtLabel}、${facts.counting.place}で行われ、選挙管理委員会の開票速報は、すべての票を数え終えた時点のものになりました。発表は、まだ「確定」の表記ではありません。このページには、その開票速報の得票数を載せていて、確定の発表が出たら更新します。`,
            links: [{ label: facts.noticeTitle, href: facts.noticeUrl }],
          }
      : status === "counting"
        ? {
            question: `${label}の開票結果は、いつ分かりますか？`,
            answer: `開票は${facts.counting.startsAtLabel}、${facts.counting.place}で行われています。確定の時刻は発表されていません。このページには、選挙管理委員会が発表した途中経過を載せていて、確定の発表が出たら更新します。`,
            links: [{ label: facts.noticeTitle, href: facts.noticeUrl }],
          }
        : {
            question: `${label}の開票結果は、いつ分かりますか？`,
            answer: `開票は${facts.counting.startsAtLabel}、${facts.counting.place}で行われます。結果が出る時刻は発表されていません。オシセンは、選挙管理委員会の発表を確かめてから、このページに載せます。`,
            links: [{ label: facts.noticeTitle, href: facts.noticeUrl }],
          };
  return [
    when,
    {
      question:
        status === "final" || complete
          ? `${label}では、何人が当選しましたか？`
          : `${label}では、何人が当選しますか？`,
      answer:
        candidateCount > 0
          ? status === "final" || complete
            ? `定数は${facts.seats}です。${candidateCount}人が立候補し、このうち${facts.seats}人が当選しました。`
            : status === "pending"
              ? `定数は${facts.seats}です。${candidateCount}人が立候補し、このうち${facts.seats}人が当選します。`
              : `定数は${facts.seats}です。${candidateCount}人が立候補していて、このうち${facts.seats}人が当選します。`
          : `定数は${facts.seats}です。`,
      links: [
        {
          label: `${label}の候補者一覧（届出順）`,
          href: `${electionHubPaths[district]}#candidates`,
        },
      ],
    },
    {
      question: "公式の開票結果は、どこで見られますか？",
      answer:
        "茨城県選挙管理委員会が、投票状況と開票状況の速報を「投開票速報」のページに載せます。確定した結果も同じページで確かめられます。",
      links: [
        {
          label: "茨城県「茨城県議会議員一般選挙に関する投開票速報」",
          href: officialElectionLinks.prefectureReturns,
        },
      ],
    },
  ];
}

/** 県議選全体の入口（/ibaraki-2026）。 */
export const prefectureHubFaq: readonly FaqItem[] = [
  {
    question: "2026年の茨城県議会議員選挙（茨城県議選）の投票日はいつですか？",
    answer: `投票日は${electionSchedule.votingDateLabel}で、その日のうちに開票されます。告示は${electionSchedule.noticeDateLabel}、期日前投票は${electionSchedule.earlyVotingLabel}です（一部の期日前投票所を除く）。`,
    links: [
      {
        label: "茨城県「茨城県議会議員一般選挙に関する各種情報」",
        href: officialElectionLinks.prefectureElection,
      },
    ],
  },
  {
    question: "茨城県議会議員の定数は何人ですか？",
    answer: `${prefectureFacts.seats}人です。県内を${prefectureFacts.districtCount}の選挙区に分け、選挙区ごとに1〜6人を選びます。`,
    links: [
      {
        label: "茨城県「茨城県議会議員一般選挙の概要」（PDF）",
        href: officialElectionLinks.prefectureOverview,
      },
    ],
  },
  {
    question: "無投票になった選挙区はどこですか？",
    answer: `${prefectureDistricts
      .filter((district) => district.uncontested)
      .map((district) => district.name)
      .join("、")}の${prefectureFacts.uncontestedDistrictCount}選挙区です（定数の合計は${prefectureFacts.uncontestedSeats}）。この選挙区では投票が行われません。`,
    links: [
      {
        label: "茨城県「茨城県議会議員一般選挙候補者及び選挙公報」",
        href: "https://www.pref.ibaraki.jp/somu/shichoson/senkyo/senkan/r8kengisen/kohosya_jyoho.html",
      },
    ],
  },
  {
    question: "茨城県議選の候補者の政策を比べる方法はありますか？",
    answer:
      "つくば市選挙区と土浦市選挙区については、オシセンが候補者全員に同じ8問を送り、7段階の回答と理由を載せています。自分も同じ質問に答えて、1問ずつ見比べられます。",
    links: [{ label: "茨城県議選2026 ボートマッチ", href: VOTEMATCH_PATH }],
  },
];
