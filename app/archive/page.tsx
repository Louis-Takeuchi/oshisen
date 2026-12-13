import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { RecordsList } from "@/components/elections/records-list";
import { RECORDS_INDEX_PATH } from "@/lib/elections";
import { electionCounts } from "@/lib/election-counts";
import { pageMetadata } from "@/lib/seo";
import styles from "@/app/ibaraki-2026/tsukuba/election.module.css";
import recordStyles from "@/components/elections/records.module.css";

export const metadata = pageMetadata(RECORDS_INDEX_PATH, {
  title: "オシセンのこれまでの記録（選挙の一覧）",
  description:
    "オシセンが取り上げた選挙の記録の一覧です。候補者の回答・対談動画・開票結果を、選挙の時点のまま残しています。2026年茨城県議会議員選挙（つくば市選挙区・土浦市選挙区）の記録を見られます。",
  index: true,
});

/**
 * オシセンのこれまでの記録（アーカイブ版仕様 v1.2 第5章）。
 * 終わった選挙を1つのページに積み上げる。選挙をまたぐページなので、アーカイブ帯は出さない。
 * 中身は lib/elections.ts（選挙の一覧データ）から出す。
 */
export default function RecordsPage() {
  return (
    <main id="main" className={`container document-page ${styles.page}`}>
      <Breadcrumbs
        items={[
          { label: "オシセン", href: "/" },
          { label: "これまでの記録", href: RECORDS_INDEX_PATH },
        ]}
      />
      <p className={recordStyles.url}>oshisen.com/archive</p>
      <h1>
        オシセンの
        <br />
        これまでの記録
      </h1>
      <p className="lead">
        オシセンが取り上げた選挙の記録です。候補者の回答・対談動画・開票結果を、選挙の時点のまま残しています。
        押すと、その選挙の記録が開きます。
      </p>

      <RecordsList counts={electionCounts()} />

      <section className={recordStyles.box} aria-labelledby="keeping-title">
        <h2 id="keeping-title">記録の残し方</h2>
        <ul>
          <li>選挙の時点の内容のまま残します。訂正したときは履歴を残します。</li>
          <li>並びは投票日の新しい順、候補者は各選挙の届出順です。</li>
          <li>
            公開期間は選挙ごとに決めて、各記録に書きます（2026年県議選は、顔写真・動画を含めて2030年12月31日まで）。
          </li>
        </ul>
      </section>
    </main>
  );
}
