import Link from "next/link";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { prefectureHubCrumb } from "@/components/elections/election-hub";
import {
  KeyPoints,
  listedCandidateCount,
} from "@/components/elections/election-summary";
import { Faq, SourceNote } from "@/components/elections/faq";
import {
  SENT_QUESTION_VERSION_LABEL,
  commonQuestions,
  districtLabels,
  districtNames,
  districtQuestions,
  districts,
  electionHubPaths,
  questionPath,
} from "@/lib/election2026";
import {
  ELECTION_FACTS_CHECKED_ON,
  VOTEMATCH_PATH,
  districtAnswersPaths,
  electionFactsCheckedOnLabel,
  electionSchedule,
  officialElectionLinks,
  votingGuidePaths,
} from "@/lib/election-facts";
import { votematchFaq } from "@/lib/election-faq";
import { pageMetadata } from "@/lib/seo";
import factStyles from "@/components/elections/election-facts.module.css";
import styles from "@/app/ibaraki-2026/tsukuba/election.module.css";

const PAGE_NAME = "茨城県議選2026 ボートマッチ";

export const metadata = pageMetadata(VOTEMATCH_PATH, {
  title: `${PAGE_NAME}｜8問で候補者と考えをくらべる（つくば市・土浦市）`,
  description:
    "2026年茨城県議会議員選挙（つくば市選挙区・土浦市選挙区）のボートマッチ。候補者に送ったものと同じ8問に7段階で答えると、候補者全員の回答と理由を1問ずつ見比べられます。一致度の点数や順位は出しません。",
  index: true,
});

/**
 * ボートマッチの入口。質問に答える画面（/diagnosis）は操作画面で検索に載せないため、
 * 「何ができるか・何をしないか」を説明する、検索から読めるページをここに置く。
 */
export default function VotematchPage() {
  const listedTotal = districts.reduce(
    (sum, district) => sum + listedCandidateCount(district),
    0,
  );
  return (
    <main id="main" className={`container document-page ${styles.page}`}>
      <Breadcrumbs
        items={[
          { label: "オシセン", href: "/" },
          prefectureHubCrumb,
          { label: "ボートマッチ", href: VOTEMATCH_PATH },
        ]}
      />
      <p className="eyebrow">つくば市選挙区・土浦市選挙区</p>
      <h1>
        {PAGE_NAME}
        <span className={styles.subtitle}>
          8問で、候補者と考えをくらべる
        </span>
      </h1>
      <p className="lead">
        「誰に投票したらいいか分からない」「候補者の違いが見えない」。
        そんなときは、候補者と同じ質問に自分も答えてみるところから始められます。
        正解はありません。「どちらかといえば」で答えて大丈夫です。
      </p>

      <KeyPoints
        items={[
          <>
            対象は、{electionSchedule.votingDateLabel}
            投開票の茨城県議会議員選挙・つくば市選挙区と土浦市選挙区です。
          </>,
          <>
            質問は8問（共通6問＋選挙区2問）。候補者
            {listedTotal > 0 ? `${listedTotal}人` : ""}
            に送った質問と同じ文に、同じ7段階で答えます。
          </>,
          <>
            一致度の点数・順位・おすすめは出しません。1問ずつ、候補者全員の回答と理由を見比べます。
          </>,
        ]}
      />

      <div className={factStyles.actions}>
        <Link href="/diagnosis" className="button primary">
          質問に答える（8問） →
        </Link>
        {districts.map((district) => (
          <Link
            key={district}
            href={districtAnswersPaths[district]}
            className="button secondary"
          >
            {districtLabels[district]}の比較表を見る →
          </Link>
        ))}
      </div>
      <p className={`caption ${factStyles.checked}`}>
        はじめに選挙区（つくば市／土浦市）を選びます。答えなくても、候補者の回答は比較表で読めます。
      </p>

      <section className={styles.section} aria-labelledby="what-heading">
        <h2 id="what-heading">ボートマッチとは</h2>
        <p>
          ボートマッチ（vote
          match）は、政策についての質問に答えると、同じ質問への候補者や政党の回答と、自分の回答を照らし合わせられるしくみです。
          選挙の争点を知り、自分の考えを整理する入口として使われています。
        </p>
        <p>
          ただし、結果はあくまで考える材料の一つです。質問に入っていない政策や、候補者の経験・人柄は分かりません。
          結果だけで決めず、回答の理由や、選挙公報、本人の発言もあわせて確かめてください。
        </p>
      </section>

      <section className={styles.section} aria-labelledby="how-heading">
        <h2 id="how-heading">オシセンのボートマッチでできること</h2>
        <ol>
          <li>
            <strong>候補者と同じ8問に答える。</strong>
            質問は{SENT_QUESTION_VERSION_LABEL}
            で、候補者に送った文のままです。「やさしい」表示に切り替えて読むこともできます。
          </li>
          <li>
            <strong>1問ずつ、候補者全員の回答と並べて見る。</strong>
            同じ7段階の目盛りに、自分の位置と候補者の名前が並びます。候補者の並びは立候補届出順です。
          </li>
          <li>
            <strong>理由を読む。</strong>
            候補者が書いた理由を、要約せずそのまま載せています。同じ「賛成」でも、理由や条件は人によって違います。
          </li>
          <li>
            <strong>動画で本人の話を聞く。</strong>
            全員に同じ質問をしたインタビュー動画「オシセン！トーク」へ進めます。
          </li>
        </ol>
        <h3>しないこと</h3>
        <ul>
          <li>
            候補者ごとの一致度の点数・順位・おすすめは作りません。質問をまたいだ合計も出しません。
          </li>
          <li>
            回答していない候補者を、反対や中立として扱いません。「未回答」とそのまま表示します。
          </li>
          <li>
            あなたの回答を、オシセンのサーバーに送ったり保存したりしません。
          </li>
        </ul>
        <div className={styles.relatedLinks}>
          <Link href="/method">回答・比較の仕組み →</Link>
          <Link href="/neutrality">中立性ポリシー →</Link>
          <Link href="/privacy">プライバシー →</Link>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="scope-heading">
        <h2 id="scope-heading">対象は県議選の2つの選挙区です</h2>
        <p>
          このボートマッチは、2026年茨城県議会議員選挙のつくば市選挙区・土浦市選挙区だけを対象にしています。
          国政選挙や、ほかの選挙区の候補者は扱っていません。
          質問は、県の仕事にかかわる2つの選挙区に共通のテーマ（路線バス、医療、保育料など）と、それぞれの市のテーマ（つくば市内の県立高校、桜川の氾濫対策など）でできています。
        </p>
        <div className={styles.relatedLinks}>
          {districts.map((district) => (
            <Link key={district} href={electionHubPaths[district]}>
              {districtLabels[district]}の候補者一覧 →
            </Link>
          ))}
          <a
            href={officialElectionLinks.prefectureElection}
            target="_blank"
            rel="noopener noreferrer"
          >
            ほかの選挙区：茨城県の公式情報 ↗
          </a>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="questions-heading">
        <h2 id="questions-heading">質問の一覧（8問）</h2>
        <p>
          2つの選挙区に共通の6問と、選挙区ごとの2問です。1問ずつ開いて、候補者の回答を先に読むこともできます。
        </p>
        <h3>共通の6問</h3>
        <ul>
          {commonQuestions.map((question) => (
            <li key={question.id}>
              <Link href={questionPath(question)} className="text-link">
                {question.themeLabel}
              </Link>
              ：{question.text}
            </li>
          ))}
        </ul>
        {districts.map((district) => (
          <div key={district}>
            <h3>{districtNames[district]}の2問</h3>
            <ul>
              {districtQuestions(district).map((question) => (
                <li key={question.id}>
                  <Link href={questionPath(question)} className="text-link">
                    {question.themeLabel}
                  </Link>
                  ：{question.text}
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className={styles.relatedLinks}>
          <Link href="/diagnosis">質問に答える →</Link>
          <Link href="/issues">政策の質問一覧 →</Link>
          <Link href="/policy-register">質問台帳（版の記録） →</Link>
        </div>
      </section>

      <Faq
        items={votematchFaq}
        className={styles.section}
        title="ボートマッチ よくある質問"
      />

      <section className={styles.section} aria-labelledby="next-heading">
        <h2 id="next-heading">次に読む</h2>
        <div className={styles.relatedLinks}>
          {districts.map((district) => (
            <Link key={district} href={votingGuidePaths[district]}>
              {districtNames[district]}の投票ガイド →
            </Link>
          ))}
          <Link href="/talk">インタビュー動画「オシセン！トーク」 →</Link>
          <Link href="/compare">2人を選んでくわしく比べる →</Link>
          <Link href="/guides/high-school-election">
            高校生と選挙のガイド →
          </Link>
        </div>
      </section>

      <SourceNote
        path={VOTEMATCH_PATH}
        pageName={PAGE_NAME}
        checkedOn={ELECTION_FACTS_CHECKED_ON}
        checkedOnLabel={electionFactsCheckedOnLabel}
        sources={[
          {
            label: "茨城県「茨城県議会議員一般選挙に関する各種情報」",
            href: officialElectionLinks.prefectureElection,
          },
        ]}
        note={`質問は${SENT_QUESTION_VERSION_LABEL}です。候補者の回答は、本人から受け取った内容をそのまま載せています。`}
      />
    </main>
  );
}
