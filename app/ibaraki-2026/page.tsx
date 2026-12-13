import Link from "next/link";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import {
  KeyPoints,
  listedCandidateCount,
} from "@/components/elections/election-summary";
import { Faq, SourceNote } from "@/components/elections/faq";
import { ResultsBoard } from "@/components/elections/results-board";
import {
  districtLabels,
  districtNames,
  districts,
  electionHubPaths,
} from "@/lib/election2026";
import {
  ELECTION_FACTS_CHECKED_ON,
  ELECTION_OFFICIAL_NAME,
  PREFECTURE_HUB_PATH,
  VOTEMATCH_PATH,
  districtAnswersPaths,
  districtElectionFacts,
  electionFactsCheckedOnLabel,
  electionResultsPaths,
  electionSchedule,
  officialElectionLinks,
  prefectureDistricts,
  prefectureFacts,
  votingGuidePaths,
} from "@/lib/election-facts";
import { prefectureHubFaq } from "@/lib/election-faq";
import { PREFECTURE_CANDIDATE_INFO_URL } from "@/lib/public-records";
import { pageMetadata } from "@/lib/seo";
import factStyles from "@/components/elections/election-facts.module.css";
import styles from "@/app/ibaraki-2026/tsukuba/election.module.css";

const PAGE_NAME = "茨城県議会議員選挙2026";

export const metadata = pageMetadata(PREFECTURE_HUB_PATH, {
  title: `${PAGE_NAME}｜日程・定数・候補者・ボートマッチ（つくば市・土浦市）`,
  description: `2026年12月13日（日）投開票の茨城県議会議員選挙（茨城県議選）の日程、定数${prefectureFacts.seats}・${prefectureFacts.districtCount}選挙区の一覧、無投票の選挙区を、県選挙管理委員会の発表にもとづいてまとめています。つくば市選挙区・土浦市選挙区は、候補者全員の政策回答・比較表・ボートマッチへ進めます。`,
  index: true,
});

/** 県議選全体の入口。選挙区ハブ（つくば市・土浦市）の親ページ。 */
export default function PrefectureHubPage() {
  const contestedCount =
    prefectureFacts.districtCount - prefectureFacts.uncontestedDistrictCount;
  const listedTotal = districts.reduce(
    (sum, district) => sum + listedCandidateCount(district),
    0,
  );
  return (
    <main id="main" className={`container document-page ${styles.page}`}>
      <Breadcrumbs
        items={[
          { label: "オシセン", href: "/" },
          { label: "茨城県議選2026", href: PREFECTURE_HUB_PATH },
        ]}
      />
      <p className="eyebrow">2026年12月13日 投開票</p>
      <h1>
        {PAGE_NAME}
        <span className={styles.subtitle}>
          日程・定数・選挙区と、候補者の政策を比べる入口
        </span>
      </h1>
      <p className="lead">
        茨城県議会議員選挙（茨城県議選）は、県の予算や条例を決める県議会の議員を選ぶ選挙です。
        このページでは、日程・定数・選挙区を県選挙管理委員会の発表にもとづいてまとめ、つくば市選挙区・土浦市選挙区の候補者情報へ案内します。
      </p>

      <KeyPoints
        items={[
          <>
            2026年の茨城県議選は、{electionSchedule.noticeDateLabel}告示、
            <strong>{electionSchedule.votingDateLabel}投開票</strong>
            です。期日前投票は{electionSchedule.earlyVotingLabel}。
          </>,
          <>
            定数は{prefectureFacts.seats}（{prefectureFacts.districtCount}
            選挙区）。このうち{prefectureFacts.uncontestedDistrictCount}
            選挙区は無投票で、投票があるのは{contestedCount}選挙区です。
          </>,
          <>
            オシセンは、つくば市選挙区・土浦市選挙区の候補者
            {listedTotal > 0 ? `${listedTotal}人` : ""}
            について、同じ質問への回答とインタビュー動画を、立候補届出順に載せています。
          </>,
        ]}
      />

      <ResultsBoard />

      <section className={styles.section} aria-labelledby="summary-heading">
        <h2 id="summary-heading">選挙の概要（茨城県議選2026）</h2>
        <div className={factStyles.tableWrap}>
          <table className={`${factStyles.table} ${factStyles.summary}`}>
            <caption>
              2026年 茨城県議会議員選挙の概要（{electionFactsCheckedOnLabel}
              確認）
            </caption>
            <tbody>
              <tr>
                <th scope="row">正式な名前</th>
                <td>{ELECTION_OFFICIAL_NAME}</td>
              </tr>
              <tr>
                <th scope="row">投票日（投開票）</th>
                <td>
                  <time dateTime={electionSchedule.votingDate}>
                    {electionSchedule.votingDateLabel}
                  </time>
                  <span className={factStyles.subtle}>
                    すべての市町村で、その日のうちに開票されます。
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
                  <span className={factStyles.subtle}>
                    一部の期日前投票所は、期間・時間が異なります。
                  </span>
                </td>
              </tr>
              <tr>
                <th scope="row">投票時間</th>
                <td>
                  午前7時〜午後7時（一部の投票所を除く）
                  <span className={factStyles.subtle}>
                    つくば市・土浦市は、午前7時〜午後6時です。
                  </span>
                </td>
              </tr>
              <tr>
                <th scope="row">定数</th>
                <td>
                  {prefectureFacts.seats}（{prefectureFacts.districtCount}
                  選挙区）
                </td>
              </tr>
              <tr>
                <th scope="row">無投票の選挙区</th>
                <td>
                  {prefectureFacts.uncontestedDistrictCount}選挙区（定数の合計
                  {prefectureFacts.uncontestedSeats}）
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className={styles.relatedLinks}>
          <a
            href={officialElectionLinks.prefectureElection}
            target="_blank"
            rel="noopener noreferrer"
          >
            茨城県：県議選の各種情報 ↗
          </a>
          <a
            href={officialElectionLinks.prefectureOverview}
            target="_blank"
            rel="noopener noreferrer"
          >
            茨城県：選挙の概要（PDF） ↗
          </a>
          <a
            href={PREFECTURE_CANDIDATE_INFO_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            茨城県：候補者・選挙公報 ↗
          </a>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="listed-heading">
        <h2 id="listed-heading">
          オシセンが候補者情報を載せている選挙区
        </h2>
        <p>
          つくば市選挙区と土浦市選挙区は、候補者全員を立候補届出順に載せています。
          回答や動画がまだない方も、同じ形で載せています。
        </p>
        <ul className={styles.themeList}>
          {districts.map((district) => {
            const count = listedCandidateCount(district);
            return (
              <li key={district}>
                <Link
                  href={electionHubPaths[district]}
                  className={styles.themeCard}
                >
                  <h3>{districtLabels[district]}</h3>
                  <p>
                    定数{districtElectionFacts[district].seats}
                    {count > 0 && `・候補者${count}人`}
                    。候補者一覧（届出順）、政策の質問への回答、インタビュー動画、県選管の公開情報。
                  </p>
                  <span className={styles.cardLink}>
                    {districtLabels[district]}のページへ{" "}
                    <span aria-hidden="true">→</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="compare-heading">
        <h2 id="compare-heading">候補者の政策を比べる（ボートマッチ・比較表）</h2>
        <p>
          候補者に送ったものと同じ8問（共通6問＋選挙区2問）に、自分も7段階で答えられます。
          一致度の点数や順位は出さず、1問ずつ、候補者全員の回答と理由を見比べる形です。
        </p>
        <div className={styles.relatedLinks}>
          <Link href={VOTEMATCH_PATH}>茨城県議選2026 ボートマッチ →</Link>
          {districts.map((district) => (
            <Link key={district} href={districtAnswersPaths[district]}>
              {districtLabels[district]}の回答 比較表 →
            </Link>
          ))}
          <Link href="/issues">政策の質問一覧 →</Link>
          <Link href="/talk">インタビュー動画 →</Link>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="voting-heading">
        <h2 id="voting-heading">投票のしかた・開票結果</h2>
        <p>
          期日前投票所の場所と時間、当日の投票時間、持ち物は、市ごとの投票ガイドにまとめています。
          開票結果は、選挙管理委員会の発表を確かめてから、選挙区ごとのページに載せます。
        </p>
        <div className={styles.relatedLinks}>
          {districts.map((district) => (
            <Link key={district} href={votingGuidePaths[district]}>
              {districtNames[district]}の投票ガイド →
            </Link>
          ))}
          {districts.map((district) => (
            <Link key={district} href={electionResultsPaths[district]}>
              {districtLabels[district]}の開票結果 →
            </Link>
          ))}
          <Link href="/guides/high-school-election">
            高校生と選挙のガイド →
          </Link>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="districts-heading">
        <h2 id="districts-heading">
          選挙区と定数の一覧（{prefectureFacts.districtCount}選挙区・定数
          {prefectureFacts.seats}）
        </h2>
        <p>
          県選挙管理委員会の資料の順に並べています。つくば市・土浦市以外の選挙区の候補者は、
          <a
            href={PREFECTURE_CANDIDATE_INFO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link"
          >
            茨城県「候補者及び選挙公報」 ↗
          </a>
          で確かめられます。
        </p>
        <div className={factStyles.tableWrap}>
          <table className={factStyles.table}>
            <caption>
              茨城県議会議員選挙の選挙区と定数（{electionFactsCheckedOnLabel}
              確認）
            </caption>
            <thead>
              <tr>
                <th scope="col">選挙区</th>
                <th scope="col">定数</th>
                <th scope="col">投票</th>
              </tr>
            </thead>
            <tbody>
              {prefectureDistricts.map((row) => (
                <tr key={row.name}>
                  <th scope="row">
                    {row.district ? (
                      <Link href={electionHubPaths[row.district]}>
                        {row.name}選挙区
                      </Link>
                    ) : (
                      `${row.name}選挙区`
                    )}
                  </th>
                  <td>{row.seats}</td>
                  <td>
                    {row.uncontested ? (
                      <span className={factStyles.mark}>無投票</span>
                    ) : row.district ? (
                      "あり（オシセンに候補者情報あり）"
                    ) : (
                      "あり"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Faq
        items={prefectureHubFaq}
        className={styles.section}
        title="茨城県議選2026 よくある質問"
      />

      <SourceNote
        path={PREFECTURE_HUB_PATH}
        pageName={PAGE_NAME}
        checkedOn={ELECTION_FACTS_CHECKED_ON}
        checkedOnLabel={electionFactsCheckedOnLabel}
        sources={[
          {
            label: "茨城県「茨城県議会議員一般選挙に関する各種情報」",
            href: officialElectionLinks.prefectureElection,
          },
          {
            label:
              "茨城県「茨城県議会議員一般選挙の概要」（PDF・選挙区と定数の表）",
            href: officialElectionLinks.prefectureOverview,
          },
          {
            label:
              "茨城県「茨城県議会議員一般選挙候補者及び選挙公報」（無投票の選挙区）",
            href: PREFECTURE_CANDIDATE_INFO_URL,
          },
        ]}
      />
    </main>
  );
}
