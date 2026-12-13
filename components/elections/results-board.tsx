import Link from "next/link";
import {
  districtLabels,
  districts,
  type District,
} from "@/lib/election2026";
import { candidatesInDistrict, isDemoData } from "@/lib/candidates2026";
import {
  districtElectionFacts,
  electionResultsPaths,
} from "@/lib/election-facts";
import {
  districtResults,
  resultsCheckedAtLabel,
  resultsProblems,
  isCountComplete,
  resultsStatusLabel,
  votesLabel,
  type DistrictResults,
} from "@/lib/election-results";
import { SHOW_RESULTS_BOARD_ON_HOME, isArchive } from "@/lib/site-phase";
import { RESULTS_PENDING_LABEL } from "@/lib/election-results";
import { CandidatePhoto } from "@/components/candidates/candidate-photo";
import styles from "./results-board.module.css";

/** 掲載してよい結果（点検を通ったもの）だけを返す。書きかけ・開票前・デモ表示中は null。 */
export function publishedResults(district: District): DistrictResults | null {
  if (isDemoData) return null;
  const results = districtResults[district];
  if (results.status === "before") return null;
  // アーカイブでは、開票が終わった数字だけを載せる（確定、または開票率100％の開票速報）。途中経過は出さない。
  if (isArchive && results.status !== "final" && !isCountComplete(results))
    return null;
  const problems = resultsProblems(
    results,
    candidatesInDistrict(district).map((candidate) => candidate.id),
    districtElectionFacts[district].seats,
  );
  return problems.length === 0 ? results : null;
}

/** 2026-12-13T20:55 → 12月13日 20時55分 */
function shortCheckedAt(checkedAt: string): string {
  return resultsCheckedAtLabel(checkedAt).replace(/^\d{4}年/, "");
}

/** トップに開票結果のボードを出すか（アーカイブでは、確定した選挙区が1つでもあるときだけ）。 */
export function showsResultsBoardOnHome(): boolean {
  if (!isArchive) return true;
  return (
    SHOW_RESULTS_BOARD_ON_HOME &&
    districts.some((district) => publishedResults(district) !== null)
  );
}

/** アーカイブで、確定の入力がまだない選挙区。数字は出さず「確定結果を確認中」とだけ出す。 */
function PendingBoard({ district }: { district: District }) {
  const label = districtLabels[district];
  return (
    <article className={styles.card} aria-labelledby={`board-${district}`}>
      <header className={styles.cardHead}>
        <h3 id={`board-${district}`}>{label}</h3>
        <span className={styles.counting}>{RESULTS_PENDING_LABEL}</span>
      </header>
      <p className={styles.meta}>
        定数{districtElectionFacts[district].seats}・立候補
        {candidatesInDistrict(district).length}人
      </p>
      <p className={styles.source}>
        確定結果を、選挙管理委員会の発表で確認しています。途中経過の数字は載せません。
      </p>
      <Link href={electionResultsPaths[district]} className={styles.more}>
        {label}の開票結果のページ <span aria-hidden="true">→</span>
      </Link>
    </article>
  );
}

function DistrictBoard({ district }: { district: District }) {
  const results = publishedResults(district);
  if (!results) return isArchive && !isDemoData ? <PendingBoard district={district} /> : null;
  const label = districtLabels[district];
  const facts = districtElectionFacts[district];
  const candidates = candidatesInDistrict(district);
  const final = results.status === "final";
  const complete = isCountComplete(results);
  return (
    <article className={styles.card} aria-labelledby={`board-${district}`}>
      <header className={styles.cardHead}>
        <h3 id={`board-${district}`}>{label}</h3>
        <span className={final ? styles.final : styles.counting}>
          {resultsStatusLabel(results)}
        </span>
      </header>
      <p className={styles.meta}>
        定数{facts.seats}・立候補{candidates.length}人
        {results.turnout && `・投票率${results.turnout}`}
        {results.progress && `・${results.progress}`}
      </p>
      <table className={styles.table}>
        <caption className="sr-only">
          {label}の開票結果（{resultsStatusLabel(results)}
          ・立候補届出順）
        </caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">届出順</th>
            <th scope="col">氏名・党派</th>
            <th scope="col">得票数</th>
            <th scope="col">結果</th>
          </tr>
        </thead>
        <tbody>
          {candidates.map((candidate) => {
            const elected = results.elected.includes(candidate.id);
            return (
              <tr key={candidate.id} className={elected ? styles.elected : undefined}>
                <td className={styles.order}>{candidate.filingOrder}</td>
                <th scope="row">
                  <span className={styles.person}>
                    <CandidatePhoto candidate={candidate} size={36} round />
                    <span>
                      <Link href={`/candidates/${candidate.id}`}>
                        {candidate.name}
                      </Link>
                      <span className={styles.party}>{candidate.partyLabel}</span>
                    </span>
                  </span>
                </th>
                <td className={styles.votes}>
                  {votesLabel(results.votes[candidate.id])}
                </td>
                <td className={styles.result}>
                  {elected ? (
                    <span className={styles.mark}>当選</span>
                  ) : final || complete ? (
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
      <p className={styles.source}>
        立候補届出順（得票の多い順ではありません）。{results.sourceName}
        を、{results.checkedAt && shortCheckedAt(results.checkedAt)}
        に確認。
        {complete
          ? "開票率100％の開票速報です（確定の発表ではありません）。当選は、得票数の多い順に定数までを表示しています。"
          : !final && "開票の途中の数字で、当選者はまだ決まっていません。"}
      </p>
      <Link href={electionResultsPaths[district]} className={styles.more}>
        {label}の開票結果をくわしく <span aria-hidden="true">→</span>
      </Link>
    </article>
  );
}

/**
 * 開票結果のボード（トップ・県議選の入口・選挙区ハブの上部に置く）。
 * アーカイブ（12/14以降）では、トップにだけ、しばらくのあいだ残す（lib/site-phase.ts の
 * SHOW_RESULTS_BOARD_ON_HOME）。選挙区ハブ・県議選の入口には出さない（仕様 v1.2 4-2）。
 * lib/election-results.ts に入力済みで点検を通った選挙区だけを出す。どこも未入力なら何も出さない。
 * 並びは常に届出順。付けるのは「当選」の印だけ。
 */
export function ResultsBoard({
  only,
  wide = false,
}: {
  /** 1つの選挙区だけを出すとき（選挙区ハブ）。 */
  readonly only?: District;
  /** トップページに置く（幅を1120pxに合わせる）。アーカイブでも出すのはここだけ。 */
  readonly wide?: boolean;
}) {
  if (isArchive && !(wide && showsResultsBoardOnHome())) return null;
  const published = (only ? [only] : districts).filter(
    (district) => publishedResults(district) !== null,
  );
  if (published.length === 0) return null;
  // 開票が終わった選挙区（確定、または開票率100％の開票速報）を先に出す。
  // 開票中の選挙区が残っているあいだだけ。全部終わったら、いつもの並び（つくば→土浦）に戻る。
  const isFinal = (district: District) => {
    const results = publishedResults(district);
    return results?.status === "final" || isCountComplete(results);
  };
  const shown = [
    ...published.filter(isFinal),
    ...published.filter((district) => !isFinal(district)),
    // アーカイブでは、確定の入力がまだない選挙区も「確定結果を確認中」として後ろに出す。
    ...(isArchive && !only
      ? districts.filter((district) => publishedResults(district) === null)
      : []),
  ];
  return (
    <section
      className={`${styles.board} ${wide ? styles.wide : ""}`}
      aria-labelledby="results-board-title"
    >
      <div className={styles.heading}>
        <span className={styles.flash}>開票結果</span>
        <h2 id="results-board-title">
          茨城県議選2026{only ? ` ${districtLabels[only]}` : ""} 開票結果
        </h2>
        <p>2026年12月13日投開票。選挙管理委員会の発表を書き写しています。</p>
      </div>
      <div className={shown.length > 1 ? styles.cards : undefined}>
        {shown.map((district) => (
          <DistrictBoard key={district} district={district} />
        ))}
      </div>
    </section>
  );
}
