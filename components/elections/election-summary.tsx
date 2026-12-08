import {
  districtLabels,
  districtNames,
  type District,
} from "@/lib/election2026";
import { candidatesInDistrict, isDemoData } from "@/lib/candidates2026";
import {
  ELECTION_FACTS_CHECKED_ON,
  districtElectionFacts,
  electionFactsCheckedOnLabel,
  electionSchedule,
  officialElectionLinks,
} from "@/lib/election-facts";
import { PREFECTURE_CANDIDATE_INFO_URL } from "@/lib/public-records";
import styles from "./election-facts.module.css";

/** 選挙区の候補者数（架空データのデモ表示中は 0＝出さない）。 */
export function listedCandidateCount(district: District): number {
  return isDemoData ? 0 : candidatesInDistrict(district).length;
}

/** 選挙区の事実情報の出典（ページ末尾の「出典・確認日」に出す）。 */
export function districtFactSources(district: District) {
  const facts = districtElectionFacts[district];
  return [
    {
      label: "茨城県「茨城県議会議員一般選挙に関する各種情報」",
      href: officialElectionLinks.prefectureElection,
    },
    {
      label: "茨城県「茨城県議会議員一般選挙の概要」（PDF）",
      href: officialElectionLinks.prefectureOverview,
    },
    {
      label: "茨城県「茨城県議会議員一般選挙候補者及び選挙公報」",
      href: PREFECTURE_CANDIDATE_INFO_URL,
    },
    { label: facts.noticeTitle, href: facts.noticeUrl },
  ];
}

/** ページ冒頭の要点（3行ほど）。何の選挙・どの選挙区・いつ、を先に言い切る。 */
export function KeyPoints({
  items,
  label = "このページの要点",
}: {
  readonly items: readonly React.ReactNode[];
  readonly label?: string;
}) {
  return (
    <div className={styles.keyPoints}>
      <strong className={styles.keyPointsLabel}>{label}</strong>
      <ul>
        {items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
      <p className={styles.checked}>
        公式情報の確認日：
        <time dateTime={ELECTION_FACTS_CHECKED_ON}>
          {electionFactsCheckedOnLabel}
        </time>
      </p>
    </div>
  );
}

/** 選挙区ごとの選挙概要表。2つの選挙区で同じ項目・同じ順。 */
export function ElectionSummaryTable({ district }: { district: District }) {
  const facts = districtElectionFacts[district];
  const label = districtLabels[district];
  const count = listedCandidateCount(district);
  return (
    <div className={styles.tableWrap}>
      <table className={`${styles.table} ${styles.summary}`}>
        <caption>
          2026年 茨城県議会議員選挙・{label}の概要（
          {electionFactsCheckedOnLabel}確認）
        </caption>
        <tbody>
          <tr>
            <th scope="row">投票日（投開票）</th>
            <td>
              <time dateTime={electionSchedule.votingDate}>
                {electionSchedule.votingDateLabel}
              </time>
              <span className={styles.subtle}>
                投票時間：{facts.votingHours}
              </span>
            </td>
          </tr>
          <tr>
            <th scope="row">告示日</th>
            <td>
              <time dateTime={electionSchedule.noticeDate}>
                {electionSchedule.noticeDateLabel}
              </time>
            </td>
          </tr>
          <tr>
            <th scope="row">期日前投票</th>
            <td>
              {electionSchedule.earlyVotingLabel}
              <span className={styles.subtle}>
                {districtNames[district]}内{facts.earlyVotingSites.length}
                か所。会場によって日程・時間が違います。
              </span>
            </td>
          </tr>
          <tr>
            <th scope="row">定数</th>
            <td>{facts.seats}</td>
          </tr>
          {count > 0 && (
            <tr>
              <th scope="row">候補者数</th>
              <td>{count}人</td>
            </tr>
          )}
          <tr>
            <th scope="row">開票</th>
            <td>
              {facts.counting.startsAtLabel}
              <span className={styles.subtle}>{facts.counting.place}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/** 期日前投票所の表（市の案内の表を、会場・住所・期間・時間の順に）。 */
export function EarlyVotingTable({ district }: { district: District }) {
  const facts = districtElectionFacts[district];
  return (
    <div className={styles.tableWrap}>
      <table className={`${styles.table} ${styles.rows}`}>
        <caption>
          {districtNames[district]}の期日前投票所（
          {facts.earlyVotingSites.length}か所・{electionFactsCheckedOnLabel}
          確認）
        </caption>
        <thead>
          <tr>
            <th scope="col">会場</th>
            <th scope="col">期間</th>
            <th scope="col">時間</th>
          </tr>
        </thead>
        <tbody>
          {facts.earlyVotingSites.map((site) => (
            <tr key={site.place}>
              <th scope="row">
                {site.place}
                <span className={styles.subtle}>{site.address}</span>
              </th>
              <td data-label="期間">
                {site.period ?? electionSchedule.earlyVotingLabel}
              </td>
              <td className={styles.nowrap} data-label="時間">
                {site.hours}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
