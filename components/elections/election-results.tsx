import Link from "next/link";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import {
  districtLabels,
  districtNames,
  electionHubPaths,
  type District,
} from "@/lib/election2026";
import { candidatesInDistrict, isDemoData } from "@/lib/candidates2026";
import {
  ELECTION_FACTS_CHECKED_ON,
  VOTEMATCH_PATH,
  districtAnswersPaths,
  districtElectionFacts,
  electionFactsCheckedOnLabel,
  electionResultsPaths,
  electionSchedule,
  officialElectionLinks,
  votingGuidePaths,
} from "@/lib/election-facts";
import {
  RESULTS_PENDING_LABEL,
  resultsCheckedAtLabel,
  isCountComplete,
  resultsStatusLabel,
  votesLabel,
} from "@/lib/election-results";
import { isArchive } from "@/lib/site-phase";
import { publishedResults } from "./results-board";
import { resultsFaq } from "@/lib/election-faq";
import { hasSeparateReading } from "@/lib/public-records";
import { pageMetadata } from "@/lib/seo";
import { prefectureHubCrumb } from "./election-hub";
import { ElectionSummaryTable, KeyPoints } from "./election-summary";
import { Faq, SourceNote } from "./faq";
import { CandidatePhoto } from "@/components/candidates/candidate-photo";
import factStyles from "./election-facts.module.css";
import styles from "@/app/ibaraki-2026/tsukuba/election.module.css";

function pageName(district: District): string {
  return `茨城県議選2026 ${districtLabels[district]}の開票結果`;
}

/** 当選した人の名前を、立候補届出順に「・」でつなぐ。 */
function electedNames(district: District, elected: readonly string[]): string {
  return candidatesInDistrict(district)
    .filter((candidate) => elected.includes(candidate.id))
    .map((candidate) => `${candidate.name}さん`)
    .join("・");
}

/** 開票結果ページのtitle・description。2つの選挙区で同じ文面（開票の状況ごと）。 */
export function electionResultsMetadata(district: District) {
  const label = districtLabels[district];
  const facts = districtElectionFacts[district];
  const results = publishedResults(district);
  const count = isDemoData ? 0 : candidatesInDistrict(district).length;
  // 共有画像は選挙区名と「開票結果」だけ（数字・当選者は入れないので、結果が変わっても差し替え不要）。
  const image = `/share/results-${district}.png?v=1`;
  if (results?.status === "final")
    return pageMetadata(electionResultsPaths[district], {
      title: `${pageName(district)}（確定）｜当選者・得票数`,
      description: `2026年12月13日（日）投開票の茨城県議会議員選挙・${label}（定数${facts.seats}）の開票結果（確定）です。当選は${electedNames(district, results.elected)}（立候補届出順）。候補者${count}人全員の得票数を、選挙管理委員会の発表にもとづいて立候補届出順に載せています。`,
      index: true,
      image,
    });
  if (results && isCountComplete(results))
    return pageMetadata(electionResultsPaths[district], {
      title: `${pageName(district)}（開票速報・開票率100％）｜当選者・得票数`,
      description: `2026年12月13日（日）投開票の茨城県議会議員選挙・${label}（定数${facts.seats}）の開票速報（開票率100％）です。得票数の多い順に定数までの${results.elected.length}人は${electedNames(district, results.elected)}（立候補届出順）。候補者${count}人全員の得票数を、選挙管理委員会の発表にもとづいて立候補届出順に載せています。確定の発表が出たら更新します。`,
      index: true,
      image,
    });
  if (results?.status === "counting")
    return pageMetadata(electionResultsPaths[district], {
      title: `${pageName(district)}（開票中）｜得票数の途中経過`,
      description: `2026年12月13日（日）投開票の茨城県議会議員選挙・${label}（定数${facts.seats}）の開票の途中経過です。候補者${count}人全員の得票数を、選挙管理委員会の発表にもとづいて立候補届出順に載せています。確定の発表が出たら更新します。`,
      index: true,
      image,
    });
  if (isArchive)
    return pageMetadata(electionResultsPaths[district], {
      title: `${pageName(district)}｜当選者・得票数（12月13日投開票）`,
      description: `2026年12月13日（日）投開票の茨城県議会議員選挙・${label}（定数${facts.seats}）の開票結果のページです。投票は終わり、確定結果を選挙管理委員会の発表で確認しています。確認できしだい、候補者${count}人全員の得票数を立候補届出順に載せます。`,
      index: true,
    });
  return pageMetadata(electionResultsPaths[district], {
    title: `${pageName(district)}｜当選者・得票数（12月13日投開票）`,
    description: `2026年12月13日（日）投開票の茨城県議会議員選挙・${label}（定数${facts.seats}）の開票結果のページです。開票は${facts.counting.startsAtLabel}、${facts.counting.place}で行われます。当選者と得票数は、選挙管理委員会の発表を確かめてから、候補者全員を立候補届出順に載せます。`,
    index: true,
    image,
  });
}

/**
 * 選挙区ごとの開票結果。開票前は開票の日時・場所と公式の確認先だけを出し、
 * 結果は lib/election-results.ts に選管発表を書き写してから表示する。
 */
export function ElectionResults({ district }: { district: District }) {
  const label = districtLabels[district];
  const name = districtNames[district];
  const facts = districtElectionFacts[district];
  const path = electionResultsPaths[district];
  const candidates = isDemoData ? [] : candidatesInDistrict(district);
  const results = publishedResults(district);
  const status = results?.status ?? "before";
  const complete = isCountComplete(results);
  const checkedAt = results?.checkedAt ?? null;
  // アーカイブで、確定の入力がまだない選挙区。数字は出さず「確定結果を確認中」とだけ出す。
  const pending = isArchive && !results;
  const statusLabel = pending ? RESULTS_PENDING_LABEL : resultsStatusLabel(results);
  return (
    <main id="main" className={`container document-page ${styles.page}`}>
      <Breadcrumbs
        items={[
          { label: "オシセン", href: "/" },
          prefectureHubCrumb,
          { label, href: electionHubPaths[district] },
          { label: "開票結果", href: path },
        ]}
      />
      <p className="eyebrow">2026年12月13日 投開票</p>
      <h1>
        茨城県議選2026
        <br />
        {label}の開票結果
      </h1>
      <p className="lead">
        2026年茨城県議会議員選挙・{label}（定数{facts.seats}
        ）の開票結果を、選挙管理委員会の発表にもとづいて載せるページです。
        予測や出口調査は載せません。
      </p>

      <KeyPoints
        items={
          results && status === "final"
            ? [
                <>
                  開票結果は<strong>確定</strong>しました。当選は、
                  <strong>{electedNames(district, results.elected)}</strong>の
                  {results.elected.length}人です（立候補届出順）。
                </>,
                <>
                  定数{facts.seats}に、{candidates.length}人が立候補しました。
                  {results.turnout && `投票率は${results.turnout}です。`}
                </>,
                <>
                  得票数は、全員を立候補届出順に載せています。投票日は
                  {electionSchedule.votingDateLabel}でした。
                </>,
              ]
            : results && complete
              ? [
                  <>
                    <strong>開票速報（開票率100％）</strong>です
                    {results.progress && `（${results.progress}）`}
                    。当選は、
                    <strong>{electedNames(district, results.elected)}</strong>の
                    {results.elected.length}人です（立候補届出順）。
                  </>,
                  <>
                    定数{facts.seats}に、{candidates.length}人が立候補しました。
                    {results.turnout && `投票率は${results.turnout}です。`}
                  </>,
                  <>
                    選挙管理委員会の発表は、まだ「確定」の表記ではありません。確定の発表が出たら更新します。得票数は、全員を立候補届出順に載せています。
                  </>,
                ]
            : results
              ? [
                  <>
                    <strong>開票の途中</strong>です
                    {results.progress && `（${results.progress}）`}
                    。当選者はまだ決まっていません。
                  </>,
                  <>
                    開票は{facts.counting.startsAtLabel}、
                    {facts.counting.place}で行われています。
                  </>,
                  <>
                    定数{facts.seats}に、{candidates.length}
                    人が立候補しています。途中経過も、全員を立候補届出順に載せています。
                  </>,
                ]
              : pending
                ? [
                    <>
                      投票は<strong>{electionSchedule.votingDateLabel}</strong>
                      に終わりました。確定結果を、選挙管理委員会の発表で確認しています。
                    </>,
                    <>
                      定数{facts.seats}に、{candidates.length}
                      人が立候補しました。確定結果は、全員を立候補届出順に載せます。
                    </>,
                    <>
                      開票は{facts.counting.startsAtLabel}、
                      {facts.counting.place}で行われました。
                    </>,
                  ]
                : [
                  <>
                    投票日は<strong>{electionSchedule.votingDateLabel}</strong>
                    。投票は{facts.votingHours}で、その日のうちに開票されます。
                  </>,
                  <>
                    開票は{facts.counting.startsAtLabel}、{facts.counting.place}
                    で行われます。
                  </>,
                  candidates.length > 0 ? (
                    <>
                      定数{facts.seats}に、{candidates.length}
                      人が立候補しています。結果は、全員を立候補届出順に載せます。
                    </>
                  ) : (
                    <>定数は{facts.seats}です。</>
                  ),
                ]
        }
      />

      <div className={factStyles.statusBox}>
        <strong>現在の状況：{statusLabel}</strong>
        {results && checkedAt ? (
          <p>
            {results.sourceName}の発表を、
            <time dateTime={`${checkedAt}:00+09:00`}>
              {resultsCheckedAtLabel(checkedAt)}
            </time>
            に確認して載せています。
            {complete
              ? `開票率100％の開票速報です${results.progress ? `（${results.progress}）` : ""}。発表は、まだ「確定」の表記ではありません。確定の発表が出たら更新します。`
              : status === "counting" &&
                `開票の途中の数字です${results.progress ? `（${results.progress}）` : ""}。確定の発表が出たら更新します。`}
          </p>
        ) : pending ? (
          <p>
            投票は終わりました。確定結果を、選挙管理委員会の発表で確認しています。
            確認できしだい、このページに載せます。途中経過の数字は載せません。
          </p>
        ) : (
          <p>
            まだ開票されていません。結果は、選挙管理委員会の発表を確かめてから、このページに載せます。
            速報は、下の公式ページで確かめられます。
          </p>
        )}
      </div>

      <section className={styles.section} aria-labelledby="results-heading">
        <h2 id="results-heading">
          {label}の当選者・得票数（立候補届出順）
        </h2>
        {candidates.length > 0 ? (
          <>
            <p>
              得票の多い順ではなく、立候補届出順に並べています。当選した人の結果の欄に「当選」の印を付けます。
              {results?.turnout && `投票率は${results.turnout}です。`}
              {results?.progress &&
                (complete
                  ? `${results.progress}の開票速報です。`
                  : `${results.progress}の途中経過です。`)}
            </p>
            <div className={factStyles.tableWrap}>
              <table className={`${factStyles.table} ${factStyles.stack}`}>
                <caption>
                  {label}の開票結果（{statusLabel}）
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className={factStyles.order}>
                      届出順
                    </th>
                    <th scope="col">氏名（ふりがな）</th>
                    <th scope="col">党派</th>
                    <th scope="col">得票数</th>
                    <th scope="col">結果</th>
                  </tr>
                </thead>
                <tbody>
                  {candidates.map((candidate) => {
                    const votes = results?.votes[candidate.id];
                    const elected =
                      results?.elected.includes(candidate.id) ?? false;
                    return (
                      <tr key={candidate.id}>
                        <td className={factStyles.order}>
                          {candidate.filingOrder}
                        </td>
                        <th scope="row">
                          <span className={factStyles.person}>
                            <CandidatePhoto candidate={candidate} size={36} round />
                            <span>
                              <Link href={`/candidates/${candidate.id}`}>
                                {candidate.name}
                              </Link>
                              {hasSeparateReading(
                                candidate.name,
                                candidate.nameKana,
                              ) && (
                                <span className={factStyles.subtle}>
                                  {candidate.nameKana}
                                </span>
                              )}
                            </span>
                          </span>
                        </th>
                        <td className={factStyles.wide} data-label="党派">
                          {candidate.partyLabel}
                        </td>
                        <td className={factStyles.nowrap} data-label="得票数">
                          {votes !== undefined
                            ? votesLabel(votes)
                            : pending
                              ? "確認中"
                              : "開票前"}
                        </td>
                        <td className={factStyles.nowrap} data-label="結果">
                          {pending ? (
                            ""
                          ) : !results ? (
                            "開票前"
                          ) : elected ? (
                            <span className={factStyles.electedMark}>当選</span>
                          ) : status === "final" || complete ? (
                            ""
                          ) : (
                            "開票中"
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p>候補者の一覧は、立候補届出の確認後に掲載します。</p>
        )}
        {results?.electedBasis && (
          <p className={factStyles.checked}>{results.electedBasis}</p>
        )}
        <div className={styles.relatedLinks}>
          <a
            href={officialElectionLinks.prefectureReturns}
            target="_blank"
            rel="noopener noreferrer"
          >
            茨城県：投開票速報（投票率・開票状況） ↗
          </a>
          <a href={facts.noticeUrl} target="_blank" rel="noopener noreferrer">
            {name}：今回の選挙の案内 ↗
          </a>
          <a
            href={facts.pastResultsUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {facts.pastResultsTitle} ↗
          </a>
        </div>
      </section>

      {results?.totals && results.totals.length > 0 && (
        <section className={styles.section} aria-labelledby="totals-heading">
          <h2 id="totals-heading">選挙全体（{label}）</h2>
          <div className={factStyles.tableWrap}>
            <table className={`${factStyles.table} ${factStyles.summary}`}>
              <caption>
                選挙管理委員会の発表にある項目だけを載せています。
              </caption>
              <tbody>
                {results.totals.map((item) => (
                  <tr key={item.label}>
                    <th scope="row">{item.label}</th>
                    <td>{item.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className={styles.section} aria-labelledby="summary-heading">
        <h2 id="summary-heading">{label}の選挙概要（県議選2026）</h2>
        <ElectionSummaryTable district={district} />
      </section>

      <Faq
        items={resultsFaq(district, candidates.length)}
        className={styles.section}
        title={`${label}の開票結果 よくある質問`}
      />

      <section className={styles.section} aria-labelledby="next-heading">
        <h2 id="next-heading">次に読む</h2>
        <p>
          結果を見る前でも後でも、候補者が同じ質問にどう答えたかを確かめられます。
        </p>
        <Link
          href={`${electionHubPaths[district]}#candidates`}
          className="button primary"
        >
          候補者の回答と動画を見る（届出順）
        </Link>
        <div className={styles.relatedLinks}>
          <Link href={electionHubPaths[district]}>
            {label}の候補者一覧（届出順） →
          </Link>
          <Link href={districtAnswersPaths[district]}>
            {label}の回答 比較表 →
          </Link>
          <Link href={VOTEMATCH_PATH}>茨城県議選2026 ボートマッチ →</Link>
          <Link href={votingGuidePaths[district]}>{name}の投票ガイド →</Link>
          <Link href="/talk">インタビュー動画 →</Link>
        </div>
      </section>

      <SourceNote
        path={path}
        pageName={pageName(district)}
        checkedOn={checkedAt ? checkedAt.slice(0, 10) : ELECTION_FACTS_CHECKED_ON}
        checkedOnLabel={
          checkedAt
            ? resultsCheckedAtLabel(checkedAt)
            : electionFactsCheckedOnLabel
        }
        sources={[
          ...(results?.sourceUrl && results.sourceName
            ? [{ label: results.sourceName, href: results.sourceUrl }]
            : []),
          ...(results?.otherSources ?? []),
          {
            label: "茨城県「茨城県議会議員一般選挙に関する投開票速報」",
            href: officialElectionLinks.prefectureReturns,
          },
          { label: facts.noticeTitle, href: facts.noticeUrl },
          {
            label: "茨城県「茨城県議会議員一般選挙の概要」（PDF）",
            href: officialElectionLinks.prefectureOverview,
          },
        ].filter(
          // 書き写した元が県の速報ページのときに、同じリンクを2回出さない。
          (source, index, list) =>
            list.findIndex((item) => item.href === source.href) === index,
        )}
        note="結果は、発表のとおりに書き写しています。候補者は、得票数にかかわらず立候補届出順に並べています。"
      />
    </main>
  );
}
