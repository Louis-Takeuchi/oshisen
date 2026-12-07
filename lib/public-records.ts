import type { District } from "./election2026.ts";

/**
 * 茨城県選挙管理委員会が公開している資料（公的な一次情報）への参照。
 * - 全候補者を同じ出典・同じ項目で扱う。ここにない情報を、報道や推測で補わない。
 * - 県選管の資料が差し替えられたら、内容を照合し直して PUBLIC_RECORDS_CHECKED_ON を更新する。
 */
export const PUBLIC_RECORDS_SOURCE_NAME = "茨城県選挙管理委員会";

/** 下の内容を県選管の資料と照合した日。 */
export const PUBLIC_RECORDS_CHECKED_ON = "2026-12-07";

/** 画面に出す確認日（例：2026年12月7日）。 */
export const publicRecordsCheckedOnLabel = PUBLIC_RECORDS_CHECKED_ON.replace(
  /^(\d{4})-(\d{2})-(\d{2})$/,
  (_, year: string, month: string, day: string) =>
    `${year}年${Number(month)}月${Number(day)}日`,
);

/** 「茨城県議会議員一般選挙候補者及び選挙公報」（全選挙区の一覧。音声読み上げ版への入口もここ）。 */
export const PREFECTURE_CANDIDATE_INFO_URL =
  "https://www.pref.ibaraki.jp/somu/shichoson/senkyo/senkan/r8kengisen/kohosya_jyoho.html";

export interface DistrictPublicDocuments {
  /** 「候補者の氏名及び党派別の一覧」（PDF）。 */
  readonly candidateListUrl: string;
  /** 選挙公報（PDF）。候補者から提出された原稿をそのまま印刷したもの。 */
  readonly gazetteUrl: string;
}

export const districtPublicDocuments: Record<District, DistrictPublicDocuments> =
  {
    tsukuba: {
      candidateListUrl:
        "https://www.pref.ibaraki.jp/somu/shichoson/senkyo/senkan/r8kengisen/documents/15tukuba_kouhosyajyouhour8.pdf",
      gazetteUrl:
        "https://www.pref.ibaraki.jp/somu/shichoson/senkyo/senkan/r8kengisen/documents/15_tsukuba_kouhou_1.pdf",
    },
    tsuchiura: {
      candidateListUrl:
        "https://www.pref.ibaraki.jp/somu/shichoson/senkyo/senkan/r8kengisen/documents/03tutiura_kouhosyajyouhour8.pdf",
      gazetteUrl:
        "https://www.pref.ibaraki.jp/somu/shichoson/senkyo/senkan/r8kengisen/documents/03_tsuchiura_kouhou2.pdf",
    },
  };

export interface FiledCandidateRecord {
  /** 県選管の一覧に載っている氏名・ふりがな・党派（照合用）。 */
  readonly name: string;
  readonly nameKana: string;
  readonly partyLabel: string;
  /**
   * 「候補者のウェブサイト等のアドレス」欄。候補者が届け出た一つのアドレスを、
   * 一覧に印字されたとおりに書く。届出がない場合は null。
   */
  readonly filedUrl: string | null;
  /**
   * 届出名とは別の表記（任意）。選挙公報など、本人が公開の場で使っていることを
   * 確認できた表記だけを入れる。報道にしか出てこない表記は入れない。
   */
  readonly altNames?: readonly string[];
}

/** 県選管「候補者の氏名及び党派別の一覧」の内容。キーは candidate_id（選挙区-届出順）。 */
export const filedCandidateRecords: Readonly<
  Record<string, FiledCandidateRecord>
> = {
  "tsukuba-01": {
    name: "塚本 一也",
    nameKana: "つかもと かずや",
    partyLabel: "自由民主党",
    filedUrl: "http://www.kazuya-tsukamoto.com/",
  },
  "tsukuba-02": {
    name: "鈴木 まさし",
    nameKana: "すずき まさし",
    partyLabel: "自由民主党",
    filedUrl: "https://suzukimasashi.net",
  },
  "tsukuba-03": {
    name: "山本 みわ",
    nameKana: "やまもと みわ",
    partyLabel: "公明党",
    filedUrl: "https://miwatsukuba.com/",
  },
  "tsukuba-04": {
    name: "長塚 翔平",
    nameKana: "ながつか しょうへい",
    partyLabel: "無所属",
    filedUrl: "https://x.com/nagatukashohei",
  },
  "tsukuba-05": {
    name: "山中 たい子",
    nameKana: "やまなか たいこ",
    partyLabel: "日本共産党",
    filedUrl: "https://jcp-net.info/jcp-tsukuba/",
  },
  "tsukuba-06": {
    name: "ヘイズ ジョン",
    nameKana: "へいず じょん",
    partyLabel: "無所属",
    filedUrl: "https://aishiterutsukuba.jp/",
  },
  "tsukuba-07": {
    name: "うの のぶこ",
    nameKana: "うの のぶこ",
    partyLabel: "つくば・市民ネットワーク",
    filedUrl: "https://tsukuba-net.jp/",
  },
  "tsukuba-08": {
    name: "堀 幸太",
    nameKana: "ほり こうた",
    partyLabel: "参政党",
    filedUrl: "https://lit.link/horikouta3",
  },
  "tsukuba-09": {
    name: "はせざわ かずひろ",
    nameKana: "はせざわ かずひろ",
    partyLabel: "国民民主党",
    filedUrl: "https://x.com/hasezawa_tsukub",
  },
  "tsukuba-10": {
    name: "宮内 もか",
    nameKana: "みやうち もか",
    partyLabel: "無所属",
    filedUrl: null,
  },
  "tsuchiura-01": {
    name: "おの つとむ",
    nameKana: "おの つとむ",
    partyLabel: "無所属",
    filedUrl: "https://youtube.com/@tsutomu_ono",
  },
  "tsuchiura-02": {
    name: "内田 まさひこ",
    nameKana: "うちだ まさひこ",
    partyLabel: "無所属",
    filedUrl: "https://x.com/wz2aqmqbbr1007",
  },
  "tsuchiura-03": {
    name: "高橋 なおこ",
    nameKana: "たかはし なおこ",
    partyLabel: "自由民主党",
    filedUrl: "https://run705.com",
  },
  "tsuchiura-04": {
    name: "いざわ 勝徳",
    nameKana: "いざわ かつのり",
    partyLabel: "自由民主党",
    filedUrl: "https://izawa-katsunori.com",
  },
  "tsuchiura-05": {
    name: "よぎ",
    nameKana: "よぎ",
    partyLabel: "無所属",
    filedUrl: "https://www.yogi3677.org/politics",
  },
  "tsuchiura-06": {
    name: "あべ ゆたか",
    nameKana: "あべ ゆたか",
    partyLabel: "公明党",
    filedUrl: "https://abe-yutaka.com",
  },
};

const withoutSpaces = (value: string) => value.replace(/\s+/gu, "");

/**
 * 候補者に対応する県選管の記録。IDだけでなく氏名も一致したときだけ返すので、
 * 架空データ（同じIDを使う）や、届出内容と食い違う行には結び付かない。
 */
export function filedRecordFor(candidate: {
  readonly id: string;
  readonly name: string;
}): FiledCandidateRecord | null {
  const record = filedCandidateRecords[candidate.id];
  if (!record) return null;
  return withoutSpaces(record.name) === withoutSpaces(candidate.name)
    ? record
    : null;
}

/** 届出アドレスとして外部リンクにできる形か（http/https のみ・認証情報なし）。 */
export function isLinkableFiledUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      url.hostname.length > 0 &&
      url.username === "" &&
      url.password === ""
    );
  } catch {
    return false;
  }
}

/** 読みを氏名と別に出す意味があるか。届出名がひらがなだけで読みと同じなら false。 */
export function hasSeparateReading(name: string, nameKana: string): boolean {
  const kana = withoutSpaces(nameKana);
  return kana.length > 0 && kana !== withoutSpaces(name);
}

/** 氏名に読みを添える。読みが氏名と同じときは繰り返さない。 */
export function nameWithReading(name: string, nameKana: string): string {
  return hasSeparateReading(name, nameKana)
    ? `${name}（${nameKana.trim()}）`
    : name;
}
