import type { District } from "./election2026.ts";

/**
 * 2026年12月13日投票・茨城県議会議員一般選挙の「事実情報」（日程・定数・投票所・開票）。
 *
 * - 出典は、茨城県選挙管理委員会と、つくば市・土浦市の公式発表だけ。報道や推測で補わない。
 * - 画面に出す日付・時刻・施設名・住所は、公式ページの表のとおりに書く（階や部屋は括弧に入れる）。
 * - 公式ページが更新されたら、内容を照合し直して ELECTION_FACTS_CHECKED_ON を更新する。
 *   画面の「確認日」と構造化データの dateModified は、この値から同じものを出す。
 * - 立候補者の総数（県全体）は、県の公式資料で確認できていないため持たない。
 */
export const ELECTION_FACTS_CHECKED_ON = "2026-12-08";

/** 2026-12-08 → 2026年12月8日 */
export function japaneseDateLabel(isoDate: string): string {
  return isoDate.replace(
    /^(\d{4})-(\d{2})-(\d{2})$/,
    (_, year: string, month: string, day: string) =>
      `${year}年${Number(month)}月${Number(day)}日`,
  );
}

export const electionFactsCheckedOnLabel = japaneseDateLabel(
  ELECTION_FACTS_CHECKED_ON,
);

/** 選挙の正式名称（県選管の表記）と、検索で使われる略称。 */
export const ELECTION_OFFICIAL_NAME = "茨城県議会議員一般選挙";
export const ELECTION_SHORT_NAME = "茨城県議選2026";

/** 選挙区ハブの親ページ（県議選全体の入口）。 */
export const PREFECTURE_HUB_PATH = "/ibaraki-2026";
export const VOTEMATCH_PATH = "/ibaraki-2026/votematch";

export const electionSchedule = {
  noticeDate: "2026-12-04",
  noticeDateLabel: "2026年12月4日（金）",
  votingDate: "2026-12-13",
  votingDateLabel: "2026年12月13日（日）",
  earlyVotingFrom: "2026-12-05",
  earlyVotingTo: "2026-12-12",
  earlyVotingLabel: "12月5日（土）〜12月12日（土）",
} as const;

export const officialElectionLinks = {
  /** 茨城県「茨城県議会議員一般選挙に関する各種情報」 */
  prefectureElection:
    "https://www.pref.ibaraki.jp/somu/shichoson/senkyo/senkan/r8kengisen/r8kengi.html",
  /** 茨城県「茨城県議会議員一般選挙の概要」（PDF）。選挙区と定数の表がある。 */
  prefectureOverview:
    "https://www.pref.ibaraki.jp/somu/shichoson/senkyo/senkan/r8kengisen/documents/gaiyou261207.pdf",
  /** 茨城県「茨城県議会議員一般選挙に関する投開票速報」 */
  prefectureReturns:
    "https://www.pref.ibaraki.jp/somu/shichoson/senkyo/senkan/r8kengisen/r8kengisokuho.html",
} as const;

export interface PrefectureDistrict {
  /** 県選管の資料での選挙区名（「選挙区」を除いた部分）。 */
  readonly name: string;
  /** 定数（選挙すべき人員）。 */
  readonly seats: number;
  /** 立候補者が定数以下で、投票が行われない選挙区。 */
  readonly uncontested: boolean;
  /** オシセンが候補者情報を掲載している選挙区。 */
  readonly district?: District;
}

/**
 * 県内の全選挙区と定数（県「茨城県議会議員一般選挙の概要」令和8年12月4日現在の表の順）。
 * 無投票の印は、県「候補者及び選挙公報」のページで「無投票」と表示されている選挙区。
 */
export const prefectureDistricts: readonly PrefectureDistrict[] = [
  { name: "水戸市・城里町", seats: 6, uncontested: false },
  { name: "日立市", seats: 4, uncontested: true },
  { name: "土浦市", seats: 3, uncontested: false, district: "tsuchiura" },
  { name: "古河市", seats: 3, uncontested: true },
  { name: "石岡市", seats: 2, uncontested: false },
  { name: "結城市", seats: 1, uncontested: true },
  { name: "龍ケ崎市・利根町", seats: 2, uncontested: false },
  { name: "下妻市", seats: 1, uncontested: false },
  { name: "常総市・八千代町", seats: 2, uncontested: true },
  { name: "常陸太田市・大子町", seats: 2, uncontested: true },
  { name: "高萩市・北茨城市", seats: 2, uncontested: false },
  { name: "笠間市", seats: 2, uncontested: false },
  { name: "取手市", seats: 2, uncontested: false },
  { name: "牛久市", seats: 2, uncontested: false },
  { name: "つくば市", seats: 5, uncontested: false, district: "tsukuba" },
  { name: "ひたちなか市", seats: 3, uncontested: false },
  { name: "鹿嶋市", seats: 1, uncontested: false },
  { name: "潮来市・行方市", seats: 1, uncontested: false },
  { name: "守谷市", seats: 1, uncontested: false },
  { name: "常陸大宮市", seats: 1, uncontested: false },
  { name: "那珂市", seats: 1, uncontested: true },
  { name: "筑西市", seats: 2, uncontested: false },
  { name: "坂東市・五霞町・境町", seats: 2, uncontested: true },
  { name: "稲敷市・河内町", seats: 1, uncontested: false },
  { name: "かすみがうら市", seats: 1, uncontested: true },
  { name: "桜川市", seats: 1, uncontested: false },
  { name: "神栖市", seats: 2, uncontested: false },
  { name: "鉾田市・茨城町・大洗町", seats: 2, uncontested: false },
  { name: "つくばみらい市", seats: 1, uncontested: true },
  { name: "小美玉市", seats: 1, uncontested: false },
  { name: "東海村", seats: 1, uncontested: true },
  { name: "美浦村・阿見町", seats: 1, uncontested: false },
];

const uncontestedDistricts = prefectureDistricts.filter(
  (district) => district.uncontested,
);

/** 県全体の数字。県の概要は「32 選挙区 62 名」。無投票の定数は上の表からの合計。 */
export const prefectureFacts = {
  districtCount: prefectureDistricts.length,
  seats: prefectureDistricts.reduce((sum, district) => sum + district.seats, 0),
  uncontestedDistrictCount: uncontestedDistricts.length,
  uncontestedSeats: uncontestedDistricts.reduce(
    (sum, district) => sum + district.seats,
    0,
  ),
} as const;

export interface EarlyVotingSite {
  /** 会場（市の表の施設名。階・部屋は括弧の中）。 */
  readonly place: string;
  readonly address: string;
  /** 開設期間。全会場共通の期間と違うときだけ書く。 */
  readonly period?: string;
  /** 投票できる時間（市の表のとおり）。 */
  readonly hours: string;
}

export interface DistrictNotice {
  readonly title: string;
  readonly body: string;
  readonly linkLabel: string;
  readonly url: string;
}

export interface DistrictElectionFacts {
  /** 定数（選挙すべき人員）。 */
  readonly seats: number;
  /** 市の、今回の選挙の案内ページ。 */
  readonly noticeUrl: string;
  readonly noticeTitle: string;
  /** 投票日当日の投票時間。 */
  readonly votingHours: string;
  /** 当日の投票所の一覧。 */
  readonly pollingPlacesUrl: string;
  readonly pollingPlacesTitle: string;
  /** 市が郵送する券の呼び名（つくば市は「投票所入場整理券」、土浦市は「投票所入場券」）。 */
  readonly ticketName: string;
  /** 券が手元にないときの扱い（市の案内の要旨）。 */
  readonly withoutTicket: string;
  /** 期日前投票で出す宣誓書の扱い（市の案内の要旨）。 */
  readonly earlyVotingDeclaration: string;
  readonly earlyVotingSites: readonly EarlyVotingSite[];
  /** 期日前投票の案内（会場の表があるページ）。 */
  readonly earlyVotingUrl: string;
  readonly earlyVotingTitle: string;
  /** 今回の選挙で、とくに気をつけること（公式発表のあるものだけ）。 */
  readonly notices: readonly DistrictNotice[];
  readonly counting: {
    /** 開票の開始（市の案内のとおり）。 */
    readonly startsAtLabel: string;
    readonly place: string;
  };
  /** 市が過去の選挙結果を載せているページ（今回の結果の掲載先は未発表）。 */
  readonly pastResultsUrl: string;
  readonly pastResultsTitle: string;
  /** 投票できる人（市の案内の要旨）。 */
  readonly eligibility: string;
  /** 最近引っ越した人への案内（市の案内の要旨）。 */
  readonly movedRecently: string;
}

const TSUKUBA_NOTICE_URL =
  "https://www.city.tsukuba.lg.jp/shisei/senkyo/kengikai2026/29776.html";
const TSUCHIURA_NOTICE_URL =
  "https://www.city.tsuchiura.lg.jp/shisei/senkyo/news/page023365.html";

export const districtElectionFacts: Record<District, DistrictElectionFacts> = {
  tsukuba: {
    seats: 5,
    noticeUrl: TSUKUBA_NOTICE_URL,
    noticeTitle: "つくば市「茨城県議会議員一般選挙（つくば市選挙区）のお知らせ」",
    votingHours: "午前7時〜午後6時",
    pollingPlacesUrl:
      "https://www.city.tsukuba.lg.jp/shisei/senkyo/1002455.html",
    pollingPlacesTitle: "つくば市「投票所一覧」",
    ticketName: "投票所入場整理券",
    withoutTicket:
      "投票所入場整理券をなくしたり、届いていなかったりしても、選挙人名簿に登録されている本人だと確認できれば投票できます。運転免許証やマイナンバーカードなどの本人確認書類を持って、投票所の係員に申し出てください。",
    earlyVotingDeclaration:
      "期日前投票では「宣誓書」に日付・氏名・生年月日・住所を記入します。入場整理券の裏面が宣誓書になっているので、自分の分を切り取り、あらかじめ記入して持っていくと受付が進みます。",
    earlyVotingSites: [
      {
        place: "つくば市役所（1階 行政情報コーナー）",
        address: "つくば市研究学園1丁目1番地1",
        hours: "午前8時30分〜午後8時",
      },
      {
        place: "市民ホールつくばね",
        address: "つくば市北条5060番地",
        hours: "午前9時〜午後7時",
      },
      {
        place: "大穂交流センター",
        address: "つくば市筑穂1丁目10番地4",
        hours: "午前9時〜午後7時",
      },
      {
        place: "豊里窓口センター",
        address: "つくば市高野1197番地20",
        hours: "午前9時〜午後7時",
      },
      {
        place: "市民ホールやたべ",
        address: "つくば市谷田部4711番地",
        hours: "午前9時〜午後7時",
      },
      {
        place: "桜総合体育館（会議室）",
        address: "つくば市流星台63番地",
        hours: "午前9時〜午後7時",
      },
      {
        place: "茎崎交流センター別館",
        address: "つくば市小茎320番地",
        hours: "午前9時〜午後7時",
      },
      {
        place: "つくば市民センター",
        address: "つくば市吾妻1丁目10番地1",
        hours: "午前9時〜午後8時",
      },
      {
        place: "イーアスつくば（2階 イーアスホールC）",
        address: "つくば市研究学園5丁目19",
        hours: "午前10時〜午後7時",
      },
      {
        place: "イオンモールつくば（3階 イオンホール）",
        address: "つくば市稲岡66番地1",
        hours: "午前10時〜午後7時",
      },
      {
        place: "筑波大学中央図書館（集会室）",
        address: "つくば市天王台1丁目1番地1",
        period: "12月8日（火）〜12月10日（木）",
        hours: "午前10時〜午後7時",
      },
    ],
    earlyVotingUrl: TSUKUBA_NOTICE_URL,
    earlyVotingTitle: "つくば市の今回の選挙の案内（期日前投票所の表）",
    notices: [
      {
        title: "つくば市は、今回の選挙から当日の投票が午後6時までです",
        body: "つくば市は、今回の選挙から、市内すべての当日投票所（76か所）の終了時刻を午後7時から午後6時に変更しています。期日前投票所の時間は変わっていません。",
        linkLabel: "つくば市「投票日当日の投票終了時刻を18時に変更します」",
        url: "https://www.city.tsukuba.lg.jp/shisei/senkyo/29440.html",
      },
    ],
    counting: {
      startsAtLabel: "12月13日（日）午後7時30分から",
      place: "つくば市桜総合体育館",
    },
    pastResultsUrl:
      "https://www.city.tsukuba.lg.jp/shisei/senkyo/kakonosenkyo/index.html",
    pastResultsTitle: "つくば市「過去の選挙」",
    eligibility:
      "2008年（平成20年）12月14日以前に生まれた日本国民で、2026年12月3日の時点で、引き続き3か月以上つくば市の住民基本台帳に記録されている人です。",
    movedRecently:
      "2026年9月4日以降につくば市へ転入届を出した人は、つくば市の選挙人名簿には載りません。茨城県内のほかの市町村から移った人は、前に住んでいた市町村の選挙管理委員会に問い合わせてください。",
  },
  tsuchiura: {
    seats: 3,
    noticeUrl: TSUCHIURA_NOTICE_URL,
    noticeTitle:
      "土浦市「令和8年12月13日（日曜日）は茨城県議会議員一般選挙の投票日です！」",
    votingHours: "午前7時〜午後6時",
    pollingPlacesUrl:
      "https://www.city.tsuchiura.lg.jp/shisei/senkyo/page000765.html",
    pollingPlacesTitle: "土浦市「投票区及び投票所」",
    ticketName: "投票所入場券",
    withoutTicket:
      "投票所入場券が手元になくても、土浦市の選挙人名簿に登録されている人で、本人確認ができれば投票できます。投票所の係員に申し出てください。運転免許証などの本人確認書類の提示を求められることがあります。期日前投票でも同じです。",
    earlyVotingDeclaration:
      "期日前投票では「宣誓書」の提出が必要です。入場券の裏面の宣誓書にあらかじめ記入していくか、会場で印刷される宣誓書の内容を確認して受付します。",
    earlyVotingSites: [
      {
        place: "土浦市役所 本庁舎（2階 201会議室）",
        address: "土浦市大和町9-1",
        hours: "午前8時30分〜午後8時",
      },
      {
        place: "荒川沖西部地区学習等供用施設",
        address: "土浦市荒川沖西2-11-28（南支所隣）",
        hours: "午前8時30分〜午後8時",
      },
      {
        place: "神立地区コミュニティセンター（2階）",
        address: "土浦市神立町682-54",
        hours: "午前8時30分〜午後8時",
      },
      {
        place: "新治地区公民館（新治地区コミュニティセンター・2階）",
        address: "土浦市藤沢982",
        hours: "午前8時30分〜午後8時",
      },
      {
        place: "イオンモール土浦（2階）",
        address: "土浦市上高津367番地",
        hours: "午前10時〜午後8時",
      },
      {
        place: "土浦ピアタウン（2階）",
        address: "土浦市真鍋新町18-13",
        hours: "午前9時30分〜午後8時",
      },
    ],
    earlyVotingUrl: TSUCHIURA_NOTICE_URL,
    earlyVotingTitle: "土浦市の今回の選挙の案内（期日前投票所の表）",
    notices: [
      {
        title: "霞ケ岡投票区は、今回の選挙から投票所が変わります",
        body: "霞ケ岡投票区（霞ケ岡町）の投票所は、旧霞ケ岡保育所から、霞ケ岡町公民館（霞ケ岡町12番1号）に変わりました。旧霞ケ岡保育所の老朽化に伴う変更です。",
        linkLabel: "土浦市の今回の選挙の案内（投票所変更のお知らせ）",
        url: TSUCHIURA_NOTICE_URL,
      },
    ],
    counting: {
      startsAtLabel: "12月13日（日）午後7時から",
      place: "霞ヶ浦文化体育会館（土浦市大岩田1051）",
    },
    pastResultsUrl:
      "https://www.city.tsuchiura.lg.jp/shisei/senkyo/senkyonokiroku/",
    pastResultsTitle: "土浦市「選挙の記録」",
    eligibility:
      "2008年（平成20年）12月14日以前に生まれた日本国民で、2026年9月3日以前から引き続き土浦市に住民登録があり、土浦市の選挙人名簿に登録されている人です。",
    movedRecently:
      "2026年9月4日以降に茨城県内のほかの市町村から土浦市へ転入した人は、土浦市では投票できません。前に住んでいた市町村で投票できる場合があるので、そちらの選挙管理委員会に問い合わせてください。",
  },
};

/** 選挙区ごとの開票結果ページ。 */
export const electionResultsPaths: Record<District, string> = {
  tsukuba: "/ibaraki-2026/tsukuba/results",
  tsuchiura: "/ibaraki-2026/tsuchiura/results",
};

/** 選挙区ごとの回答比較表（検索に載せる固定URL。/answers は操作画面のまま）。 */
export const districtAnswersPaths: Record<District, string> = {
  tsukuba: "/ibaraki-2026/tsukuba/answers",
  tsuchiura: "/ibaraki-2026/tsuchiura/answers",
};

/** 市ごとの投票ガイド。 */
export const votingGuidePaths: Record<District, string> = {
  tsukuba: "/tsukuba/elections",
  tsuchiura: "/tsuchiura/elections",
};
