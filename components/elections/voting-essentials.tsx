import Link from "next/link";
import {
  districtLabels,
  districtNames,
  electionHubPaths,
  type District,
} from "@/lib/election2026";
import {
  districtElectionFacts,
  electionResultsPaths,
  electionSchedule,
  officialElectionLinks,
} from "@/lib/election-facts";
import {
  EarlyVotingTable,
  ElectionSummaryTable,
  KeyPoints,
  listedCandidateCount,
} from "./election-summary";
import guideStyles from "@/app/tsukuba/elections/guide.module.css";

/** 投票ガイド冒頭の要点。2つの市で同じ項目・同じ順。 */
export function VotingKeyPoints({ district }: { district: District }) {
  const facts = districtElectionFacts[district];
  const name = districtNames[district];
  return (
    <KeyPoints
      label="2026年 茨城県議選の要点"
      items={[
        <>
          投票日は<strong>{electionSchedule.votingDateLabel}</strong>。{name}
          の投票時間は<strong>{facts.votingHours}</strong>です。
        </>,
        <>
          期日前投票は{electionSchedule.earlyVotingLabel}。{name}内
          {facts.earlyVotingSites.length}
          か所で、会場によって日程・時間が違います。
        </>,
        <>
          {facts.ticketName}
          が手元になくても、本人確認ができれば投票できます。
        </>,
      ]}
    />
  );
}

/**
 * 今回の県議選で投票するための要点（期日前投票 → 投票日 → 持ち物 → 開票）。
 * 2つの市で同じ構成。数字と施設名は lib/election-facts.ts（公式発表を確認した値）から出す。
 */
export function VotingEssentials({ district }: { district: District }) {
  const facts = districtElectionFacts[district];
  const name = districtNames[district];
  const label = districtLabels[district];
  const count = listedCandidateCount(district);
  return (
    <>
      <section className="document-section" id="early-voting">
        <h2>{name}の期日前投票（県議選2026）：場所と時間</h2>
        <p>
          期日前投票の期間は
          <strong>{electionSchedule.earlyVotingLabel}</strong>です。{name}
          の期日前投票所は{facts.earlyVotingSites.length}
          か所で、会場によって日程・時間が違います。
        </p>
        <EarlyVotingTable district={district} />
        <p>{facts.earlyVotingDeclaration}</p>
        <a
          href={facts.earlyVotingUrl}
          className="text-link"
          target="_blank"
          rel="noopener noreferrer"
        >
          {facts.earlyVotingTitle}を見る ↗
        </a>
      </section>

      <section className="document-section" id="voting-day">
        <h2>投票日（12月13日）：投票時間と投票所</h2>
        <p>
          投票日は<strong>{electionSchedule.votingDateLabel}</strong>、{name}
          の投票時間は<strong>{facts.votingHours}</strong>です。
          当日は、{facts.ticketName}に書かれた投票所で投票します。
        </p>
        {facts.notices.map((notice) => (
          <div key={notice.title} className={guideStyles.notice}>
            <h3>{notice.title}</h3>
            <p>{notice.body}</p>
            <a
              href={notice.url}
              className="text-link"
              target="_blank"
              rel="noopener noreferrer"
            >
              {notice.linkLabel} ↗
            </a>
          </div>
        ))}
        <div className={guideStyles.links}>
          <a
            href={facts.pollingPlacesUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {facts.pollingPlacesTitle} ↗
          </a>
          <a href={facts.noticeUrl} target="_blank" rel="noopener noreferrer">
            {name}の今回の選挙の案内 ↗
          </a>
        </div>
      </section>

      <section className="document-section" id="what-to-bring">
        <h2>持ち物：{facts.ticketName}がなくても投票できる</h2>
        <p>
          世帯ごとに郵送される{facts.ticketName}
          から、自分の分を切り離して持っていきます。
        </p>
        <p>{facts.withoutTicket}</p>
        <h3>投票できる人</h3>
        <p>
          今回の選挙で{name}で投票できるのは、{facts.eligibility}
        </p>
        <p>{facts.movedRecently}</p>
        <a
          href={facts.noticeUrl}
          className="text-link"
          target="_blank"
          rel="noopener noreferrer"
        >
          {facts.noticeTitle} ↗
        </a>
      </section>

      <section className="document-section" id="election-summary">
        <h2>{label}の選挙概要と開票</h2>
        <ElectionSummaryTable district={district} />
        <p>
          開票は{facts.counting.startsAtLabel}、{facts.counting.place}
          で行われます。
          {count > 0 &&
            `${label}は定数${facts.seats}に${count}人が立候補しています。`}
        </p>
        <div className={guideStyles.links}>
          <Link href={`${electionHubPaths[district]}#candidates`}>
            {label}の候補者一覧（届出順） →
          </Link>
          <Link href={electionResultsPaths[district]}>
            {label}の開票結果 →
          </Link>
          <a
            href={officialElectionLinks.prefectureReturns}
            target="_blank"
            rel="noopener noreferrer"
          >
            茨城県：投開票速報 ↗
          </a>
        </div>
      </section>
    </>
  );
}
