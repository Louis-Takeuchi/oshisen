import Link from "next/link";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { CandidatePhoto } from "@/components/candidates/candidate-photo";
import {
  districtLabels,
  districts,
  type District,
} from "@/lib/election2026";
import {
  candidatesInDistrict,
  hasPolicyAnswers,
  isDemoData,
  mainVideoFor,
  type Candidate2026,
} from "@/lib/candidates2026";
import {
  districtElectionFacts,
  electionResultsPaths,
  officialElectionLinks,
} from "@/lib/election-facts";
import {
  RESULTS_PENDING_LABEL,
  resultsCheckedAtLabel,
} from "@/lib/election-results";
import {
  RECORDS_INDEX_PATH,
  currentElection,
  electionDateLabel,
  electionRecordPath,
  regionNames,
  upcomingElections,
} from "@/lib/elections";
import {
  RECORD_NUMBERS_PENDING,
  ibaraki2026Timeline,
  mediaCoverage,
} from "@/lib/election-record";
import { pageMetadata } from "@/lib/seo";
import { contactEmail, contactMailto } from "@/lib/site-contact";
import publicationRules from "@/lib/publication-rules.json";
import { publishedResults } from "./results-board";
import factStyles from "./election-facts.module.css";
import styles from "@/app/ibaraki-2026/tsukuba/election.module.css";
import recordStyles from "./records.module.css";

const election = currentElection;
const path = electionRecordPath(election.id);
const PAGE_NAME = `${election.shortName} オシセンの記録`;

export const electionRecordMetadata = pageMetadata(path, {
  title: `${PAGE_NAME}（掲載したものと使われ方）`,
  description: `2026年12月13日投票の${election.name}（${election.districts.join("・")}）で、オシセンが掲載したものの記録です。候補者ごとの掲載状況（届出順）、取り組みの年表、開票結果への入口をまとめています。候補者の回答と動画は、12月12日の最終更新のまま残しています。`,
  index: true,
});

/** 政策の回答の掲載状況（掲載規約の中立的なラベルだけ）。 */
function answerLabel(candidate: Candidate2026): string {
  if (hasPolicyAnswers(candidate.id))
    return candidate.participationStatus === "一部回答" ? "一部" : "あり";
  return candidate.participationStatus === "本人から不参加の連絡"
    ? candidate.participationStatus
    : "未回答";
}

function StatusTable({ district }: { district: District }) {
  const list = candidatesInDistrict(district);
  return (
    <div className={factStyles.tableWrap}>
      <table className={factStyles.table}>
        <caption>
          {districtLabels[district]}（届出順。12月12日の最終更新時点）
        </caption>
        <thead>
          <tr>
            <th scope="col" className={factStyles.order}>
              届出
            </th>
            <th scope="col">氏名・党派</th>
            <th scope="col">政策の回答</th>
            <th scope="col">対談動画</th>
          </tr>
        </thead>
        <tbody>
          {list.map((candidate) => (
            <tr key={candidate.id}>
              <td className={factStyles.order}>{candidate.filingOrder}</td>
              <th scope="row">
                <span className={factStyles.person}>
                  <CandidatePhoto candidate={candidate} size={36} round />
                  <span>
                    <Link href={`/candidates/${candidate.id}`}>
                      {candidate.name}
                    </Link>
                    <span className={factStyles.subtle}>
                      {candidate.partyLabel}
                    </span>
                  </span>
                </span>
              </th>
              <td className={factStyles.nowrap}>{answerLabel(candidate)}</td>
              <td className={factStyles.nowrap}>
                {mainVideoFor(candidate.id) ? "あり" : "動画なし"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * 選挙ごとの記録（アーカイブ版仕様 v1.2 第6章）。
 * その選挙でオシセンが「何を、誰に、同じ条件で、どれだけ届けたか」を残すページ。候補者を評価するページではない。
 * - 並びは届出順。当選者の氏名・当落の印はここに出さず、開票結果のページに任せる。
 * - 候補者ごとの閲覧数・再生数・メッセージ数は出さない。
 * - 「運営から」（振り返り）は、文面が決まってから足す（成人掲載責任者の確認が要る）。
 */
export function ElectionRecord() {
  // いちばん新しい確認日時（並べ替えは使わず、大きいほうを残す）。
  const lastCheckedAt = districts
    .map((district) => publishedResults(district)?.checkedAt ?? "")
    .reduce((latest, value) => (value > latest ? value : latest), "");
  const media = mediaCoverage();
  const upcoming = upcomingElections();
  return (
    <main id="main" className={`container document-page ${styles.page}`}>
      <Breadcrumbs
        items={[
          { label: "オシセン", href: "/" },
          { label: "これまでの記録", href: RECORDS_INDEX_PATH },
          { label: election.shortName, href: path },
        ]}
      />
      <p className="eyebrow">
        {election.noticeDate && `${electionDateLabel(election.noticeDate)} 告示`}
        {" → "}
        {election.votingDate &&
          `${electionDateLabel(election.votingDate).replace(/^\d+年/, "")} 投票`}
      </p>
      <h1>
        {election.shortName}
        <br />
        オシセンの記録
      </h1>
      <p className="lead">
        選挙期間に、オシセンが掲載したものと、使われ方の記録です。
        候補者の回答と動画は、12月12日の最終更新のまま残しています。
      </p>

      <section className={styles.section} aria-labelledby="record-results">
        <h2 id="record-results">選挙の結果</h2>
        <div className={recordStyles.resultCards}>
          {districts.map((district) => {
            const results = publishedResults(district);
            const count = isDemoData ? 0 : candidatesInDistrict(district).length;
            return (
              <div key={district} className={recordStyles.resultCard}>
                <strong>{districtLabels[district]}</strong>
                <span>
                  定数{districtElectionFacts[district].seats}
                  {count > 0 && `・立候補${count}人`}
                </span>
                <span>
                  投票率 {results?.turnout ?? `—（${RESULTS_PENDING_LABEL}）`}
                </span>
                <Link href={electionResultsPaths[district]}>
                  開票結果を見る →
                </Link>
              </div>
            );
          })}
        </div>
        <p className={recordStyles.small}>
          数字は選挙管理委員会の確定の発表から書き写しています。当選者と得票数は、開票結果のページに届出順で載せています。
        </p>
      </section>

      <section className={styles.section} aria-labelledby="record-numbers">
        <h2 id="record-numbers">数字で見る</h2>
        <p className={recordStyles.pending}>{RECORD_NUMBERS_PENDING}</p>
        <p className={recordStyles.small}>
          合計と選挙区ごとの数字だけを、出所と期間をつけて載せます。候補者ごとの数字は載せません。
        </p>
      </section>

      {!isDemoData && (
        <section className={styles.section} aria-labelledby="record-status">
          <h2 id="record-status">候補者ごとの掲載状況</h2>
          <p>
            届出のあった全員を、届出順に載せています。「政策の回答」「対談動画」は、オシセンでの掲載の有無です。
          </p>
          {districts.map((district) => (
            <StatusTable key={district} district={district} />
          ))}
          <p className={recordStyles.small}>
            名前を押すと、その人のページが開きます。当落の印はここには付けません。
          </p>
        </section>
      )}

      <section className={styles.section} aria-labelledby="record-timeline">
        <h2 id="record-timeline">取り組みの記録</h2>
        <ol className={recordStyles.timeline}>
          {ibaraki2026Timeline.map((entry) => (
            <li
              key={entry.when}
              className={entry.ongoing ? recordStyles.ongoing : undefined}
            >
              <span className={recordStyles.when}>{entry.when}</span>
              <p>{entry.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.section} aria-labelledby="record-contents">
        <h2 id="record-contents">掲載したもの</h2>
        <ul className={recordStyles.linkList}>
          <li>
            <Link href="/issues">
              政策の質問8問と解説 <span aria-hidden="true">→</span>
            </Link>
          </li>
          <li>
            <Link href="/answers">
              全員の回答を見くらべる <span aria-hidden="true">→</span>
            </Link>
          </li>
          <li>
            <Link href="/talk">
              インタビュー動画「オシセン！トーク」 <span aria-hidden="true">→</span>
            </Link>
          </li>
          <li>
            <Link href="/guides/high-school-election">
              選挙ガイド <span aria-hidden="true">→</span>
            </Link>
          </li>
          <li>
            <Link href="/neutrality">
              中立性ポリシー <span aria-hidden="true">→</span>
            </Link>
          </li>
          <li>
            <a href={publicationRules.href} type="application/pdf">
              候補者向け掲載規約（PDF） <span aria-hidden="true">→</span>
            </a>
          </li>
        </ul>
      </section>

      {media.length > 0 && (
        <section className={styles.section} aria-labelledby="record-media">
          <h2 id="record-media">メディア掲載</h2>
          <div className={recordStyles.mediaChips}>
            {media.map((item) => (
              <Link key={item.id} href={`/news#${item.id}`}>
                {item.label}
              </Link>
            ))}
          </div>
        </section>
      )}

      {upcoming.length > 0 && (
        <section className={styles.section} aria-labelledby="record-next">
          <h2 id="record-next">次の選挙</h2>
          {upcoming.map((next) => (
            <div key={next.id} className={recordStyles.regionNext}>
              <span className={recordStyles.cardTop}>次の選挙</span>
              <strong>
                {next.whenLabel} {next.name}
              </strong>
              <p>
                日程は{regionNames[next.regions[0]]}
                選挙管理委員会の発表後に掲載します。
              </p>
              <Link href={`/${next.regions[0]}`}>
                {regionNames[next.regions[0]]}の選挙を見る →
              </Link>
            </div>
          ))}
        </section>
      )}

      <div className={styles.relatedLinks}>
        <Link href={RECORDS_INDEX_PATH}>
          ほかの選挙の記録（これまでの記録） →
        </Link>
      </div>

      <section className={styles.section} aria-labelledby="record-sources">
        <h2 id="record-sources">出典・確認日</h2>
        <p className={recordStyles.small}>
          選挙の結果：選挙管理委員会の発表（
          {lastCheckedAt
            ? `${resultsCheckedAtLabel(lastCheckedAt)}に確認`
            : RESULTS_PENDING_LABEL}
          ）。出典は
          {districts.map((district, index) => (
            <span key={district}>
              {index > 0 && "・"}
              <Link href={electionResultsPaths[district]} className="text-link">
                {districtLabels[district]}の開票結果
              </Link>
            </span>
          ))}
          のページと、
          <a
            href={officialElectionLinks.prefectureReturns}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link"
          >
            茨城県の投開票速報
          </a>
          にあります。掲載状況は、12月12日の最終更新時点の掲載データです。誤りに気づいたら
          <a href={contactMailto} className="text-link">
            {contactEmail}
          </a>
          へお知らせください。掲載の基準は
          <Link href="/neutrality" className="text-link">
            中立性ポリシー
          </Link>
          にまとめています。
        </p>
      </section>
    </main>
  );
}
