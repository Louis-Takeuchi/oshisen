import Link from "next/link";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import {
  HUB_CANDIDATES_ANCHOR,
  SENT_QUESTION_VERSION_LABEL,
  commonQuestions,
  districtLabels,
  districtNames,
  districtQuestions,
  electionHubPaths,
  questionPath,
  type District,
} from "@/lib/election2026";
import { candidatesInDistrict, isDemoData } from "@/lib/candidates2026";
import { allAnswersPath } from "@/lib/all-answers";
import {
  PREFECTURE_CANDIDATE_INFO_URL,
  PUBLIC_RECORDS_SOURCE_NAME,
  districtPublicDocuments,
  hasSeparateReading,
  publicRecordsCheckedOnLabel,
} from "@/lib/public-records";
import { project } from "@/lib/project";
import { pageMetadata } from "@/lib/seo";
import styles from "@/app/ibaraki-2026/tsukuba/election.module.css";

export { electionHubPaths };

export const electionGuidePaths: Record<District, string> = {
  tsukuba: "/tsukuba/elections",
  tsuchiura: "/tsuchiura/elections",
};

/** 選挙区ハブのtitle・description。2つの選挙区で同じ文面（選挙区名と人数だけが違う）。 */
export function electionHubMetadata(district: District) {
  const name = districtNames[district];
  const label = districtLabels[district];
  const count = isDemoData ? 0 : candidatesInDistrict(district).length;
  const questionsNote = `候補者に送った政策の質問（共通6問＋${name}の2問）`;
  return pageMetadata(electionHubPaths[district], {
    title:
      count > 0
        ? `2026年 茨城県議会議員選挙 ${label}｜候補者一覧（届出順）と政策の質問`
        : `2026年 茨城県議会議員選挙 ${label}`,
    description:
      count > 0
        ? `2026年茨城県議会議員選挙・${label}の候補者${count}人を、届出順の一覧にしています。一人ずつ、政策の質問への本人回答・インタビュー動画・県選挙管理委員会の公開情報を確かめられます。${questionsNote}と掲載方針も紹介します。`
        : `2026年茨城県議会議員選挙・${label}に向けたオシセンの案内。${questionsNote}、情報の見方、掲載方針を紹介します。`,
    index: true,
  });
}

/** 県議選・選挙区ハブ。つくば市・土浦市で同じ構成（選挙区の間で扱いをそろえる）。 */
export function ElectionHub({ district }: { district: District }) {
  const name = districtNames[district];
  const label = districtLabels[district];
  const hubPath = electionHubPaths[district];
  const otherDistrict: District =
    district === "tsukuba" ? "tsuchiura" : "tsukuba";
  const questions = [...commonQuestions, ...districtQuestions(district)].sort(
    (a, b) => a.order - b.order || a.id.localeCompare(b.id),
  );
  // 架空データ（デモ表示）の候補者は、検索に載るこのページには出さない。
  const candidates = isDemoData ? [] : candidatesInDistrict(district);
  const documents = districtPublicDocuments[district];
  return (
    <main id="main" className={`container document-page ${styles.page}`}>
      <Breadcrumbs
        items={[
          { label: "オシセン", href: "/" },
          { label: `2026年 茨城県議選・${label}`, href: hubPath },
        ]}
      />
      <p className="eyebrow">政策の問いから、本人のことばへ。</p>
      <h1>
        {project.electionYear}年 {project.electionName}
        <br />
        {label}
      </h1>
      <p className="lead">
        オシセンは、{label}
        を対象に、候補者の政策への回答と、その理由や経験を知るための情報を掲載しています。
        候補者に送った政策の質問（共通6問＋{name}
        の2問）と、情報をどのように確認・掲載するかもあわせて公開しています。
      </p>

      <div className={styles.status}>
        <strong className={styles.statusLabel}>{project.status}</strong>
        <p>
          候補者情報・本人回答・インタビュー動画を、立候補届出順に掲載しています。
          政策の質問は{SENT_QUESTION_VERSION_LABEL}で、候補者に送った文のままです。
        </p>
      </div>

      {candidates.length > 0 && (
        <section
          id={HUB_CANDIDATES_ANCHOR}
          className={styles.section}
          aria-labelledby="candidates-heading"
        >
          <h2 id="candidates-heading">
            {label}の候補者一覧（届出順・{candidates.length}人）
          </h2>
          <p>
            立候補を届け出た{candidates.length}
            人を、届出順に全員載せています。オシセンへの回答や動画がまだない方も、同じ形で載せています。
            名前を選ぶと、その人の政策の回答・インタビュー動画・公開情報のページが開きます。
          </p>
          <ol className={styles.candidateList}>
            {candidates.map((candidate) => (
              <li key={candidate.id}>
                <Link
                  href={`/candidates/${candidate.id}`}
                  className={styles.candidateLink}
                >
                  <span className={styles.candidateOrder} aria-hidden="true">
                    {candidate.filingOrder}
                  </span>
                  <span className={styles.candidateText}>
                    <span className={styles.candidateName}>
                      {candidate.name}
                    </span>
                    {hasSeparateReading(candidate.name, candidate.nameKana) && (
                      <span className={styles.candidateKana}>
                        {candidate.nameKana}
                      </span>
                    )}
                  </span>
                  <span className={styles.candidateMeta}>
                    {[candidate.partyLabel, candidate.incumbency]
                      .filter(Boolean)
                      .join("・")}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
          <p className={styles.sourceNote}>
            氏名・ふりがな・党派・並び順は、{PUBLIC_RECORDS_SOURCE_NAME}
            の「候補者の氏名及び党派別の一覧」と照合しています（
            {publicRecordsCheckedOnLabel}確認）。
          </p>
          <div className={styles.relatedLinks}>
            <a
              href={documents.candidateListUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              県選管：{label}の候補者一覧（PDF） ↗
            </a>
            <a
              href={documents.gazetteUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {label}の選挙公報（PDF） ↗
            </a>
            <a
              href={PREFECTURE_CANDIDATE_INFO_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              県選管：候補者情報・選挙公報のページ ↗
            </a>
            <Link href="/candidates">写真つきの候補者一覧 →</Link>
          </div>
        </section>
      )}

      <section className={styles.section} aria-labelledby="scope-heading">
        <h2 id="scope-heading">対象としている選挙・地域</h2>
        <p>
          オシセンの実証プロジェクトは、2026年の茨城県議会議員選挙・つくば市選挙区と土浦市選挙区の両地域を対象にしています。
          このページでは、{label}
          でのオシセンの取り組みを紹介しています。投票日や立候補者の確定情報は、選挙管理委員会の公式発表をご確認ください。
        </p>
        <dl className={styles.facts}>
          <div>
            <dt>対象選挙</dt>
            <dd>
              {project.electionYear}年 {project.electionName}
            </dd>
          </div>
          <div>
            <dt>対象地域</dt>
            <dd>茨城県 {label}</dd>
          </div>
          <div>
            <dt>公開している情報</dt>
            <dd>候補者の回答・インタビュー動画（届出順）、政策の質問（候補者送付版）、質問台帳、回答の見方、掲載・公平性の方針</dd>
          </div>
        </dl>
        <p>
          投票日や投票方法を調べたい方は、
          <Link href={electionGuidePaths[district]} className="text-link">
            {name}の選挙ガイド
          </Link>
          へ。日程・投票所・選挙公報・結果の公式確認先を案内しています。
        </p>
      </section>

      <section className={styles.section} aria-labelledby="issues-heading">
        <h2 id="issues-heading">政策の質問（共通6問＋{name}の2問）</h2>
        <p>
          候補者の皆さんに送った質問と同じ文です。1問ずつ開いて、自分でも答えられます。候補者の回答は、立候補届出順に各質問のページへ並べています。
        </p>
        <ul className={styles.themeList}>
          {questions.map((question) => (
            <li key={question.id}>
              <Link
                href={questionPath(question)}
                className={styles.themeCard}
              >
                <h3>{question.themeLabel}</h3>
                <p>{question.text}</p>
                <span className={styles.cardLink}>
                  この質問を見る・答える <span aria-hidden="true">→</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {candidates.length > 0 && (
          <div className={styles.relatedLinks}>
            <Link href={allAnswersPath(district)}>
              {label}の候補者全員の回答を見くらべる →
            </Link>
          </div>
        )}
      </section>

      <section className={styles.section} aria-labelledby="preparation-heading">
        <h2 id="preparation-heading">候補者情報の掲載</h2>
        <p>
          候補者へ共通の質問を行い、本人の回答と、その理由を確認してから掲載しています。
          本人の立場と確認状況が混同されないよう、本人回答・公開資料・未回答を区別して掲載します。
        </p>
        <ul>
          <li>同じ質問に対する政策の回答（7段階）と、その理由</li>
          <li>共通インタビュー「オシセン！トーク」で本人が話した経験や判断の理由</li>
          <li>インタビュー動画の本編・1分間フラッシュ・切り抜き</li>
          <li>公式情報へのリンク、出典・確認日</li>
        </ul>
        <p>
          利用者が自分で投票について考えられるよう、本人の政策回答を一問ずつ、その理由とともに見比べられる形で掲載しています。
        </p>
        <div className={styles.relatedLinks}>
          <Link href="/talk">インタビュー動画「オシセン！トーク」 →</Link>
          <Link href="/stories">本人に尋ねる共通の質問 →</Link>
          <Link href="/method">回答・比較の仕組み →</Link>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="read-more-heading">
        <h2 id="read-more-heading">情報の見方・掲載方針</h2>
        <p>
          質問の版の記録は質問台帳へ、掲載・編集の共通基準は中立性ポリシーへ。
          質問に答える前に、仕組みを確かめることもできます。
        </p>
        <div className={styles.relatedLinks}>
          <Link href="/issues">政策の質問一覧 →</Link>
          <Link href="/policy-register">政策の質問台帳 →</Link>
          <Link href="/sources">情報源・掲載状況 →</Link>
          <Link href="/neutrality">中立性ポリシー →</Link>
          <Link href="/diagnosis">質問に答える →</Link>
          <Link href="/about">オシセンについて →</Link>
          <Link href={electionHubPaths[otherDistrict]}>
            {districtLabels[otherDistrict]}のページ →
          </Link>
          <Link href="/guides/high-school-election">
            高校生と選挙のガイド →
          </Link>
        </div>
      </section>
    </main>
  );
}
