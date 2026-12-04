import {
  generatedBackgroundAnswers,
  generatedCandidates,
  generatedCorrections,
  generatedDataSource,
  generatedPolicyAnswers,
  generatedVideos,
  type GeneratedCandidate,
} from "./generated/sheet-data.ts";
import {
  districts,
  getSentQuestion,
  isScaleValue,
  type District,
  type ScaleValue,
} from "./election2026.ts";
import { isSafeResourceUrl } from "./resources.ts";

/**
 * 2026年茨城県議選の候補者データ（シートの approved=TRUE 行のみが元データ）。
 * - どの画面でも選挙区ごとの立候補届出順。一致度・閲覧数・五十音などで並べ替えない。
 * - 本人の回答はそのまま掲載し、要約や評価を加えない。
 */

export interface Candidate2026 {
  readonly id: string;
  readonly district: District;
  readonly filingOrder: number;
  readonly name: string;
  readonly nameKana: string;
  readonly partyLabel: string;
  /** 現・新・元 */
  readonly incumbency: string;
  /** 投票日（2026-12-13）時点の年齢。全員そろうまで null。 */
  readonly age: number | null;
  /** public/candidates/ 配下のファイル名。未提供なら null。 */
  readonly photoFilename: string | null;
  readonly profile: string;
  readonly urls: {
    readonly official?: string;
    readonly x?: string;
    readonly instagram?: string;
    readonly youtube?: string;
    readonly facebook?: string;
  };
  readonly participationStatus: string;
  readonly updatedAt: string;
}

export interface CandidatePolicyAnswer {
  readonly candidateId: string;
  readonly questionId: string;
  /** 7段階の位置。非回答のときは null。 */
  readonly value: ScaleValue | null;
  /** 「判断材料が足りない」「設問の前提に異議がある」「回答しない」など。未回答は空文字。 */
  readonly nonAnswer: string;
  /** 理由の全文。改行も含めて入力どおりに表示する。 */
  readonly reason: string;
  readonly answeredOn: string;
}

export interface CandidateBackgroundAnswer {
  readonly candidateId: string;
  readonly itemId: string;
  readonly answerType: string;
  readonly text: string;
}

export interface CandidateCorrection {
  readonly candidateId: string;
  readonly target: string;
  readonly date: string;
  readonly type: string;
  readonly text: string;
}

export interface CandidateVideo {
  readonly candidateId: string;
  readonly videoType: string;
  readonly youtubeUrl: string;
  readonly title: string;
  readonly duration: string;
  readonly chapters: readonly { readonly time: string; readonly label: string }[];
  readonly publishAt: string;
}

/** 掲載状況ラベル。「拒否」という言葉は使わない。 */
export function participationStatusLabel(status: string): string {
  switch (status) {
    case "一部回答":
    case "確認中":
    case "公開済み":
    case "本人から不参加の連絡":
      return status;
    case "未回答":
    case "未依頼":
    case "依頼中":
    default:
      return "未回答";
  }
}

function isDistrict(value: string): value is District {
  return (districts as readonly string[]).includes(value);
}

function safeUrl(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed && isSafeResourceUrl(trimmed) ? trimmed : undefined;
}

function toCandidate(row: GeneratedCandidate): Candidate2026 | null {
  if (!row.candidateId.trim() || !row.name.trim()) return null;
  if (!isDistrict(row.district)) return null;
  if (
    row.filingOrder === null ||
    !Number.isInteger(row.filingOrder) ||
    row.filingOrder < 1
  )
    return null;
  return {
    id: row.candidateId,
    district: row.district,
    filingOrder: row.filingOrder,
    name: row.name,
    nameKana: row.nameKana,
    partyLabel: row.partyLabel,
    incumbency: row.incumbency,
    age:
      row.age !== null && Number.isInteger(row.age) && row.age > 0
        ? row.age
        : null,
    photoFilename: /^[\w.-]+\.(?:jpg|jpeg|png|webp)$/i.test(row.photoFilename)
      ? row.photoFilename
      : null,
    profile: row.profile,
    urls: {
      official: safeUrl(row.urlOfficial),
      x: safeUrl(row.urlX),
      instagram: safeUrl(row.urlInstagram),
      youtube: safeUrl(row.urlYoutube),
      facebook: safeUrl(row.urlFacebook),
    },
    participationStatus: participationStatusLabel(row.participationStatus),
    updatedAt: row.updatedAt,
  };
}

/** 届出順。表示順はこの並びを常に使う。 */
export const candidates2026: readonly Candidate2026[] = generatedCandidates
  .map(toCandidate)
  .filter((candidate): candidate is Candidate2026 => candidate !== null)
  .sort(
    (a, b) =>
      districts.indexOf(a.district) - districts.indexOf(b.district) ||
      a.filingOrder - b.filingOrder ||
      a.id.localeCompare(b.id),
  );

export const candidateIds2026: readonly string[] = candidates2026.map(
  (candidate) => candidate.id,
);

export function getCandidate2026(id: string): Candidate2026 | undefined {
  return candidates2026.find((candidate) => candidate.id === id);
}

export function candidatesInDistrict(
  district: District,
): readonly Candidate2026[] {
  return candidates2026.filter(
    (candidate) => candidate.district === district,
  );
}

const knownCandidate = (candidateId: string) =>
  candidateIds2026.includes(candidateId);

/** 候補者の政策回答。value と non_answer は片方だけ。両方空は「未回答」として扱う。 */
export const candidatePolicyAnswers: readonly CandidatePolicyAnswer[] =
  generatedPolicyAnswers
    .filter(
      (row) =>
        knownCandidate(row.candidateId) &&
        getSentQuestion(row.questionId) !== undefined,
    )
    .map((row) => {
      const value = isScaleValue(row.value) ? row.value : null;
      const nonAnswer = value === null ? row.nonAnswer.trim() : "";
      return {
        candidateId: row.candidateId,
        questionId: row.questionId.toUpperCase(),
        value,
        nonAnswer,
        reason: row.reason,
        answeredOn: row.answeredOn,
      };
    });

export function getCandidatePolicyAnswer(
  candidateId: string,
  questionId: string,
): CandidatePolicyAnswer | undefined {
  return candidatePolicyAnswers.find(
    (answer) =>
      answer.candidateId === candidateId && answer.questionId === questionId,
  );
}

/** 非回答・未回答の表示文言。回答行がない場合は「未回答」。 */
export function candidateAnswerStateLabel(
  answer: CandidatePolicyAnswer | undefined,
): string {
  if (!answer) return "未回答";
  if (answer.value !== null) return "";
  return answer.nonAnswer || "未回答";
}

export const candidateBackgroundAnswers: readonly CandidateBackgroundAnswer[] =
  generatedBackgroundAnswers.filter((row) => knownCandidate(row.candidateId));

export function getBackgroundAnswer(
  candidateId: string,
  itemId: string,
): CandidateBackgroundAnswer | undefined {
  return candidateBackgroundAnswers.find(
    (answer) => answer.candidateId === candidateId && answer.itemId === itemId,
  );
}

export const candidateCorrections: readonly CandidateCorrection[] =
  generatedCorrections.filter((row) => knownCandidate(row.candidateId));

export function correctionsFor(
  candidateId: string,
): readonly CandidateCorrection[] {
  return candidateCorrections.filter(
    (correction) => correction.candidateId === candidateId,
  );
}

function parseChapters(
  raw: string,
): readonly { time: string; label: string }[] {
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => {
      const match = line.match(/^(\d{1,2}:\d{2}(?::\d{2})?)\s+(.+)$/);
      return match ? { time: match[1], label: match[2] } : null;
    })
    .filter((chapter): chapter is { time: string; label: string } =>
      Boolean(chapter),
    );
}

/** YouTubeのURLから動画IDを取り出す（youtube.com/watch?v=、youtu.be/、shorts/ に対応）。 */
export function youtubeVideoId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return null;
    const host = parsed.hostname.replace(/^www\./, "");
    let id = "";
    if (host === "youtu.be") id = parsed.pathname.slice(1);
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (parsed.pathname === "/watch") id = parsed.searchParams.get("v") ?? "";
      else {
        const match = parsed.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/);
        id = match?.[1] ?? "";
      }
    } else return null;
    return /^[\w-]{6,20}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export const candidateVideos: readonly CandidateVideo[] = generatedVideos
  .filter(
    (row) =>
      knownCandidate(row.candidateId) &&
      youtubeVideoId(row.youtubeUrl) !== null,
  )
  .map((row) => ({
    candidateId: row.candidateId,
    videoType: row.videoType,
    youtubeUrl: row.youtubeUrl,
    title: row.title,
    duration: row.duration,
    chapters: parseChapters(row.chapters),
    publishAt: row.publishAt,
  }));

export function videosFor(candidateId: string): readonly CandidateVideo[] {
  return candidateVideos.filter((video) => video.candidateId === candidateId);
}

/**
 * 動画種別の表示名（シートの video_type は main／本編／フル動画、flash／1分間フラッシュ、
 * 人となり、政策 など）。
 */
export function videoTypeLabel(videoType: string): string {
  if (videoType === "main" || videoType === "本編" || videoType === "フル動画")
    return "本編";
  if (videoType === "flash" || videoType.includes("フラッシュ"))
    return "1分間フラッシュ";
  if (videoType === "clip" || videoType.includes("切り抜き")) return "切り抜き";
  return videoType;
}

/**
 * 候補者ごとに並べる動画の種別（2026-12-04 公開分：1人につき4本）。
 * 全員この順で並べ、ない種別は出さない。
 */
export const VIDEO_TYPE_ORDER: readonly string[] = [
  "本編",
  "1分間フラッシュ",
  "人となり",
  "政策",
];

/** 候補者の動画を、決まった種別の順に並べたもの（順に入らない種別は後ろへ）。 */
export function orderedVideosFor(candidateId: string): readonly CandidateVideo[] {
  const rank = (video: CandidateVideo) => {
    const index = VIDEO_TYPE_ORDER.indexOf(videoTypeLabel(video.videoType));
    return index < 0 ? VIDEO_TYPE_ORDER.length : index;
  };
  return [...videosFor(candidateId)].sort((a, b) => rank(a) - rank(b));
}

export function mainVideoFor(candidateId: string): CandidateVideo | undefined {
  return videosFor(candidateId).find(
    (video) => videoTypeLabel(video.videoType) === "本編",
  );
}

export function flashVideoFor(candidateId: string): CandidateVideo | undefined {
  return videosFor(candidateId).find(
    (video) => videoTypeLabel(video.videoType) === "1分間フラッシュ",
  );
}

/**
 * 政策の質問に1問でも回答（7段階または「判断材料が足りない」などの選択）があるか。
 * 1行もなければ、一覧では「未回答」とそのまま表示する（行は消さない）。
 */
export function hasPolicyAnswers(candidateId: string): boolean {
  return candidatePolicyAnswers.some(
    (answer) =>
      answer.candidateId === candidateId &&
      (answer.value !== null || answer.nonAnswer !== ""),
  );
}

/** 公開中の対談動画（本編）の本数。公開状況の表示に使う。 */
export const publishedMainVideoCount = candidates2026.filter((candidate) =>
  Boolean(mainVideoFor(candidate.id)),
).length;

/** 候補者情報が1人でも掲載されているか（届出確認後の取り込みで true になる）。 */
export const hasPublishedCandidates = candidates2026.length > 0;

/**
 * 架空データ（候補者A〜D）を表示するデモ状態か。
 * true のあいだは全ページにデモ表示バナーを出し、候補者ページは noindex・
 * サイトマップ除外にする（実在の候補者と誤解させない・検索に載せないため）。
 * `npm run data:import` で実データを取り込むと false になる。
 */
export const isDemoData = generatedDataSource === "fixtures";

export const DEMO_DATA_BANNER_TEXT =
  "機能紹介のためのデモ表示中：いま掲載している候補者A〜Dは架空のデータで、実在の候補者ではありません。実際の候補者情報・回答・動画は、立候補届出の確認後に届出順で掲載します。";

/**
 * 経験と判断の背景（H01〜H04）と最優先にすること（F01）の設問。
 * 見出しと設問文は、候補者送付版の質問票（回答用｜2026年10月30日版）の原文のまま。
 */
export const backgroundItems: readonly {
  readonly id: string;
  readonly title: string;
  readonly text: string;
}[] = [
  {
    id: "H01",
    title: "取り組みの原点",
    text: "県政で取り組みたい課題につながった経験を一つ教えてください。そのとき、何に問題を感じ、自分で何をしましたか。",
  },
  {
    id: "H02",
    title: "意見が分かれたときの判断",
    text: "仕事・学業・地域活動などで、立場の違う人たちの意見が分かれた経験を一つ教えてください。何を確かめ、何を基準に判断し、どのように説明しましたか。",
  },
  {
    id: "H03",
    title: "考え方や進め方の見直し",
    text: "当初の考えや進め方を見直した経験を一つ教えてください。何がきっかけで、何を変え、その後をどう確かめましたか。",
  },
  {
    id: "H04",
    title: "接点のない住民との関わり",
    text: "これまで接点のない住民の意見を、どのように受け取り、県政への提案に反映するか判断しますか。その判断の理由と活動の進み具合を、どこで、どの程度の頻度で伝えますか。",
  },
  {
    id: "F01",
    title: "最優先にすること",
    text: "今回の質問に含まれていない課題も含め、次の任期で最優先に取り組みたい県政課題を一つ挙げてください。その課題を県全体の中で優先する理由と、県議として最初に行う働きかけは何ですか。いつまでに、何をもって進み具合を確かめますか。また、今回の回答で追加の県費が必要になる取り組みを含め、必要額の見通しと財源をどう考えますか。既存事業の見直しや他の政策への影響も説明してください。金額が未算定の場合は、その旨と算定に必要な情報を教えてください。",
  },
];
