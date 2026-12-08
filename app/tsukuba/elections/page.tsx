import Link from "next/link";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { electionHubPaths } from "@/components/elections/election-hub";
import { districtFactSources } from "@/components/elections/election-summary";
import { Faq, SourceNote } from "@/components/elections/faq";
import {
  VotingEssentials,
  VotingKeyPoints,
} from "@/components/elections/voting-essentials";
import {
  ELECTION_FACTS_CHECKED_ON,
  PREFECTURE_HUB_PATH,
  VOTEMATCH_PATH,
  districtElectionFacts,
  electionFactsCheckedOnLabel,
} from "@/lib/election-facts";
import { votingGuideFaq } from "@/lib/election-faq";
import { pageMetadata } from "@/lib/seo";
import styles from "./guide.module.css";

const electionHubPath = electionHubPaths.tsukuba;
const facts = districtElectionFacts.tsukuba;
const PAGE_NAME = "つくば市の選挙・投票ガイド";

const official = {
  city: "https://www.city.tsukuba.lg.jp/shisei/senkyo/index.html",
  system: "https://www.city.tsukuba.lg.jp/shisei/senkyo/1002454.html",
  pollingPlaces: "https://www.city.tsukuba.lg.jp/shisei/senkyo/1002455.html",
  pollingHours: "https://www.city.tsukuba.lg.jp/shisei/senkyo/29440.html",
  results:
    "https://www.city.tsukuba.lg.jp/shisei/senkyo/kakonosenkyo/index.html",
  prefecture:
    "https://www.pref.ibaraki.jp/somu/shichoson/senkyo/senkan/index2.html",
  prefecturalElection:
    "https://www.pref.ibaraki.jp/somu/shichoson/senkyo/senkan/r8kengisen/r8kengi.html",
} as const;

export const metadata = pageMetadata("/tsukuba/elections", {
  title: `${PAGE_NAME}｜期日前投票の場所・投票時間・投票所（茨城県議選2026）`,
  description: `つくば市の選挙と投票のガイド。2026年12月13日（日）の茨城県議会議員選挙について、期日前投票所${facts.earlyVotingSites.length}か所の場所と時間、当日の投票時間（${facts.votingHours}）、持ち物、開票の日時を、市と県の発表にもとづいてまとめています。市長選・市議選・県議選の違いと、候補者情報の調べ方も案内します。`,
  index: true,
});

export default function TsukubaElectionsPage() {
  return (
    <main id="main" className={`container document-page ${styles.page}`}>
      <Breadcrumbs
        items={[
          { label: "オシセン", href: "/" },
          { label: PAGE_NAME, href: "/tsukuba/elections" },
        ]}
      />
      <p className="eyebrow">地域の選挙を調べる</p>
      <h1>
        {PAGE_NAME}
        <span className={styles.subtitle}>
          期日前投票の場所・投票時間・投票所（茨城県議選2026）
        </span>
      </h1>
      <p className="lead">
        2026年12月13日の茨城県議会議員選挙について、つくば市での期日前投票の場所と時間、当日の投票時間、持ち物をまとめました。
        つくば市で投票する選挙の種類や、候補者情報・選挙結果の調べ方も案内します。
      </p>
      <VotingKeyPoints district="tsukuba" />
      <p className={styles.byline}>
        <span>
          作成：<Link href="/about">オシセン（運営者情報）</Link>
        </span>
        <span>
          公式情報の確認日：
          <time dateTime={ELECTION_FACTS_CHECKED_ON}>
            {electionFactsCheckedOnLabel}
          </time>
        </span>
      </p>

      <nav className={styles.contents} aria-label="このページの目次">
        <a href="#early-voting">期日前投票の場所と時間</a>
        <a href="#voting-day">投票日の時間と投票所</a>
        <a href="#what-to-bring">持ち物・投票できる人</a>
        <a href="#election-summary">選挙概要と開票</a>
        <a href="#schedule">選挙の日程</a>
        <a href="#election-types">選挙の種類</a>
        <a href="#voting">投票所・不在者投票の確認先</a>
        <a href="#candidates">候補者・選挙公報</a>
        <a href="#results">選挙結果</a>
        <a href="#compare">政策の見比べ方</a>
        <a href="#faq">よくある質問</a>
      </nav>

      <VotingEssentials district="tsukuba" />

      <section className="document-section" id="schedule">
        <h2>つくば市で行われる選挙の日程は？</h2>
        <p>
          茨城県選挙管理委員会は、2026年の茨城県議会議員一般選挙の投票日を
          <strong>12月13日（日）</strong>と案内しています。告示日は12月4日（金）でした。
          県が案内する期日前投票の期間は12月5日（土）〜12月12日（土）ですが、一部の投票所では異なります。
          つくば市内の会場ごとの日程・時間は、このページの
          <a href="#early-voting" className="text-link">
            期日前投票の表
          </a>
          にまとめています。
        </p>
        <p>
          出典：
          <a href={official.prefecturalElection} className="text-link">
            茨城県「2026年茨城県議会議員一般選挙 各種情報」
          </a>
          、
          <a href={facts.noticeUrl} className="text-link">
            {facts.noticeTitle}
          </a>
        </p>
        <p>
          この県議選は、つくば市長選挙・つくば市議会議員選挙とは別の選挙です。
          今後の選挙の告知は
          <a href={official.city} className="text-link">
            つくば市の選挙情報
          </a>
          と
          <a href={official.prefecture} className="text-link">
            茨城県選挙管理委員会
          </a>
          で確認できます。検索結果では、選挙名と実施年まで確かめましょう。
        </p>
      </section>

      <section className="document-section" id="election-types">
        <h2>市長選・市議選・県議選は何が違う？</h2>
        <p>
          「つくば市の選挙」という言葉だけでは、どの役職を選ぶ選挙かは決まりません。
          まず正式な選挙名を確認すると、候補者情報や結果を取り違えずに探せます。
        </p>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <caption>つくば市で投票する主な選挙と選ぶ人</caption>
            <thead>
              <tr>
                <th scope="col">選挙の名前</th>
                <th scope="col">選ぶ人</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">つくば市長選挙</th>
                <td>つくば市の市長</td>
              </tr>
              <tr>
                <th scope="row">つくば市議会議員選挙</th>
                <td>つくば市議会の議員</td>
              </tr>
              <tr>
                <th scope="row">茨城県知事選挙</th>
                <td>茨城県の知事</td>
              </tr>
              <tr>
                <th scope="row">茨城県議会議員選挙</th>
                <td>
                  茨城県議会の議員。オシセンの対象は、つくば市選挙区・土浦市選挙区です。
                </td>
              </tr>
              <tr>
                <th scope="row">衆議院議員選挙・参議院議員選挙</th>
                <td>国会の議員</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          選挙の種類や投票できる条件は、
          <a href={official.system} className="text-link">
            つくば市「選挙のしくみ」
          </a>
          にまとまっています。住所を移した場合などは、選挙の種類によって確認する条件が異なります。
        </p>
      </section>

      <section className="document-section" id="voting">
        <h2>投票所・期日前投票はどこで確認する？</h2>
        <h3>投票日当日の投票所</h3>
        <p>
          当日は、投票所入場整理券に書かれた投票所を確認します。
          市の投票所一覧では、投票所の住所と対象地区を調べられます。
          過去の選挙の案内をそのまま使わず、今回の入場整理券と照らし合わせましょう。
        </p>
        <a href={official.pollingPlaces} className="text-link">
          つくば市「投票所一覧」を見る →
        </a>
        <h3>学校・仕事・旅行などで当日に行けない場合</h3>
        <p>
          投票日に学業や仕事などの予定がある場合には、期日前投票という方法があります。
          会場・開設日・受付時間は、今回の選挙の案内や投票所入場整理券で確認してください。
          つくば市外に滞在している場合の不在者投票や、投票の際の支援についても、市の案内から確認できます。
        </p>
        <a href={official.system} className="text-link">
          つくば市「選挙のしくみ」で投票方法を確認する →
        </a>
        <p>
          18歳を迎える高校生や、初めて投票する方には、
          <Link href="/guides/high-school-election" className="text-link">
            高校生と選挙のガイド
          </Link>
          でも、選挙権や情報の調べ方を紹介しています。
        </p>
      </section>

      <section className="document-section" id="candidates">
        <h2>候補者情報・選挙公報を探す</h2>
        <p>
          まず市・県の選挙ページで、対象の選挙名・実施年・選挙区を確かめます。
          候補者一覧や選挙公報が公開されたら、その選挙のページから確認しましょう。
          過去の立候補歴や、立候補予定という報道だけで、今回の正式な候補者一覧を判断しないことが大切です。
        </p>
        <div className={styles.links}>
          <a href={official.city}>つくば市の選挙情報 →</a>
          <a href={official.prefecturalElection}>
            2026年茨城県議選の公式情報 →
          </a>
        </div>
        <p>
          候補者本人のサイトや発言を読むときも、公開日・対象の選挙・元の文章や動画を確認します。
          短い切り抜きだけでは分からない、条件や理由まで読むと、政策の違いを整理しやすくなります。
        </p>
      </section>

      <section className="document-section" id="results">
        <h2>つくば市の選挙結果・投票率を調べる</h2>
        <p>
          つくば市の「過去の選挙」から、各選挙の結果を確認できます。
          2024年10月27日の市長選・市議選、2025年9月7日の県議会議員つくば市選挙区補欠選挙などは、別々の記録です。
          得票数や投票率を比べるときは、実施日と集計対象をそろえ、速報か確定結果かも確認しましょう。
        </p>
        <a href={official.results} className="text-link">
          つくば市「過去の選挙」で結果を調べる →
        </a>
      </section>

      <section className="document-section" id="compare">
        <h2>つくばの暮らしから、政策を見比べる</h2>
        <p>
          公共交通、教育、子育てなど、気になることを入口にして、候補者の考えを同じ項目で整理してみましょう。
          市と県のどちらが関わる政策なのかを確かめることも、地域の選挙を考える手がかりになります。
        </p>
        <ol>
          <li>
            <strong>知りたいテーマを決める。</strong>
            通学・通勤の移動など、暮らしの中で気になることを言葉にします。
          </li>
          <li>
            <strong>本人の一次情報を読む。</strong>
            選挙公報や公式サイト、発言の全文から、そのテーマについての説明を探します。
          </li>
          <li>
            <strong>理由と実現の条件を比べる。</strong>
            何を変えるのか、なぜ必要なのか、誰が担うのか、予算や時期はどう考えているのかを整理します。
          </li>
          <li>
            <strong>分からない部分を残す。</strong>
            説明が見つからないことと、反対していることは別です。推測で回答を埋めず、確認したいこととして残します。
          </li>
        </ol>
        <p>
          オシセンでは、2026年茨城県議選・つくば市選挙区に向けて、候補者に送った政策の質問（共通6問＋つくば市の2問）を公開しています。
          候補者の回答とインタビュー動画は、立候補届出順に掲載しています。
          利用者が自分で投票について考えられるよう、政策の問いと情報の見方を紹介しています。
        </p>
        <div className={styles.links}>
          <Link href={electionHubPath}>
            2026年茨城県議選・つくば市選挙区の候補者一覧 →
          </Link>
          <Link href={VOTEMATCH_PATH}>茨城県議選2026 ボートマッチ →</Link>
          <Link href={PREFECTURE_HUB_PATH}>茨城県議選2026 全体の案内 →</Link>
          <Link href="/tsuchiura/elections">土浦市の選挙ガイド →</Link>
          <Link href="/issues">政策の質問一覧 →</Link>
          <Link href="/method">政策回答の比較方法 →</Link>
          <Link href="/sources">情報源・掲載状況 →</Link>
          <Link href="/neutrality">中立性ポリシー →</Link>
        </div>
      </section>

      <Faq
        items={votingGuideFaq("tsukuba")}
        title="つくば市の投票 よくある質問（県議選2026）"
      />

      <SourceNote
        path="/tsukuba/elections"
        pageName={PAGE_NAME}
        checkedOn={ELECTION_FACTS_CHECKED_ON}
        checkedOnLabel={electionFactsCheckedOnLabel}
        sources={[
          ...districtFactSources("tsukuba"),
          {
            label: "つくば市「投票日当日の投票終了時刻を18時に変更します」",
            href: official.pollingHours,
          },
          { label: facts.pollingPlacesTitle, href: facts.pollingPlacesUrl },
        ]}
      />
    </main>
  );
}
