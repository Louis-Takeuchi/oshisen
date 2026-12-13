import Link from "next/link";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { districtLabels, electionHubPaths } from "@/lib/election2026";
import { candidatesInDistrict, isDemoData } from "@/lib/candidates2026";
import { votingGuidePaths } from "@/lib/election-facts";
import {
  archivedElections,
  electionDateLabel,
  elections,
  regionNames,
  type Region,
} from "@/lib/elections";
import { pageMetadata } from "@/lib/seo";
import { TrackedLink } from "@/components/site/tracked-link";
import styles from "@/app/ibaraki-2026/tsukuba/election.module.css";
import recordStyles from "./records.module.css";

export function regionPageMetadata(region: Region) {
  const name = regionNames[region];
  return pageMetadata(`/${region}`, {
    title: `${name}の選挙（次の選挙・過去の選挙の記録）`,
    description: `${name}に関わる選挙を、次の選挙・過去の選挙の順に並べています。2026年茨城県議会議員選挙・${districtLabels[region]}の記録（候補者の回答・対談動画・開票結果）と、${name}の投票ガイドへ進めます。`,
    index: true,
  });
}

/**
 * 地域ページ（アーカイブ版仕様 v1.2 8-3）。その地域に関わる選挙（次・過去）と投票ガイド。
 * 候補者・立候補予定者の情報は載せない。選挙をまたぐページなので、アーカイブ帯は出さない。
 */
export function RegionPage({ region }: { region: Region }) {
  const name = regionNames[region];
  const upcoming = elections.filter(
    (election) =>
      election.status !== "archive" && election.regions.includes(region),
  );
  const past = archivedElections().filter((election) =>
    election.regions.includes(region),
  );
  const count = isDemoData ? 0 : candidatesInDistrict(region).length;
  return (
    <main id="main" className={`container document-page ${styles.page}`}>
      <Breadcrumbs
        items={[
          { label: "オシセン", href: "/" },
          { label: name, href: `/${region}` },
        ]}
      />
      <p className={recordStyles.url}>oshisen.com/{region}</p>
      <h1>{name}の選挙</h1>
      <p className="lead">
        {name}に関わる選挙を、次の選挙・過去の選挙の順に並べています。
      </p>

      {upcoming.length > 0 && (
        <section className={styles.section} aria-labelledby="region-next">
          <h2 id="region-next">次の選挙</h2>
          {upcoming.map((election) => (
            <div key={election.id} className={recordStyles.regionNext}>
              <span className={recordStyles.cardTop}>
                {election.whenLabel}
                <span className={recordStyles.badgeSoft}>準備中</span>
              </span>
              <strong>{election.name}</strong>
              <p>
                日程・定数は、{name}選挙管理委員会の発表後に掲載します。
              </p>
            </div>
          ))}
        </section>
      )}

      {past.length > 0 && (
        <section className={styles.section} aria-labelledby="region-past">
          <h2 id="region-past">過去の選挙（記録）</h2>
          {past.map((election) => (
            <TrackedLink
              key={election.id}
              href={electionHubPaths[region]}
              className={recordStyles.pastCard}
              event={{ name: "records_card_click", electionId: election.id }}
            >
              <span className={recordStyles.cardTop}>
                {election.votingDate &&
                  `${electionDateLabel(election.votingDate)} 投票`}
                <span className={recordStyles.badgeSoft}>アーカイブ</span>
              </span>
              <strong>
                {election.name}
                <br />
                {districtLabels[region]}
              </strong>
              <span className={recordStyles.chips}>
                {count > 0 && <span>候補者{count}人の回答</span>}
                <span>対談動画</span>
                <span>開票結果</span>
              </span>
              <span className={recordStyles.cardUrl}>
                oshisen.com{electionHubPaths[region]} →
              </span>
            </TrackedLink>
          ))}
        </section>
      )}

      <section className={styles.section} aria-labelledby="region-voting">
        <h2 id="region-voting">投票のしかた</h2>
        <ul className={recordStyles.linkList}>
          <li>
            <Link href={votingGuidePaths[region]}>
              {name}の選挙・投票ガイド <span aria-hidden="true">→</span>
            </Link>
          </li>
          <li>
            <Link href="/guides/high-school-election">
              はじめての方へ 高校生のための選挙ガイド{" "}
              <span aria-hidden="true">→</span>
            </Link>
          </li>
        </ul>
        <p className={recordStyles.small}>
          このページには、候補者・立候補予定者の情報は載せません。候補者の情報は、それぞれの選挙のページに届出順で載せます。
        </p>
      </section>
    </main>
  );
}
