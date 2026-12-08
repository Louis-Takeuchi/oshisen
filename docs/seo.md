# 検索公開の運用

正規URLは `https://www.oshisen.com`。`lib/seo.ts` をcanonical・OGP・構造化データ・robots・サイトマップの共通設定とします。`SITE_URL` を変更するときは本番のHTTPS正規ドメインを指定し、Vercelのドメイン転送も合わせて変更してください。現在、HTTPと非wwwからの永久転送はVercelで動作しています。末尾スラッシュはNext.jsが除去します。308は301同様の永久転送です。

## インデックス対象

| 対象                                                                       | 方針                                           |
| -------------------------------------------------------------------------- | ---------------------------------------------- |
| `/`、`/news`、`/about`、`/method`、`/sources`、`/privacy`                  | index                                          |
| `/issues`、`/stories`、`/policy-register`                                  | 準備状況・草案・未検証の状態を明示してindex    |
| `/guides/high-school-election`、`/tsukuba/elections`                       | 出典付きの選挙入門・地域の情報案内としてindex |
| `/ibaraki-2026/tsukuba`、`/ibaraki-2026/tsuchiura`                         | 選挙区ハブ（選挙概要・候補者一覧・質問）としてindex |
| `/ibaraki-2026`、`/ibaraki-2026/votematch`                                 | 県議選全体の入口、ボートマッチの説明としてindex |
| `/ibaraki-2026/<選挙区>/results`                                           | 開票結果（開票前は開票の日時・場所だけ）としてindex |
| `/ibaraki-2026/<選挙区>/answers`                                           | 選挙区ごとの回答比較表。実在の候補者を掲載しているあいだだけindex |
| `/research`                                                                | 手元のJSONを確認する作業画面のためnoindex      |
| `/diagnosis`、`/questions`、`/results`、`/compare`、`/saved`、`/interests` | アプリ操作・個人の状態を表示するためnoindex    |
| `/answers`                                                                 | 選挙区の切り替えと利用者の回答の重ね表示がある操作画面のためnoindex |
| `/candidates`、`/candidates/[id]`                                          | 公開確認が完了した実在データだけindex。2026-12-04から16人を掲載 |

すべてfollowを許可します。robots.txtではクロールを許可して、ページのnoindexを読めるようにします。Vercel Preview・Developmentと開発サーバーでは公開ページもnoindexになり、サイトマップは空です。Sites側の閲覧制限はそのまま維持します。

`/issues?theme=...` は既存の操作画面として維持し、canonicalを `/issues` に統一します。テーマの説明を検索から読むURLは選挙ハブ配下に固定します。新しい候補者・Podcastの公開手順は [seo-publication.md](seo-publication.md) を参照してください。

サイトマップにはindex対象の正規URLだけを含めます。更新日を毎回現在時刻にする擬似的なlastmodは出力しません。Organizationは全ページ、WebSiteはホーム、BreadcrumbListは選挙ガイド・選挙ハブ配下・候補者ページへ出力します。候補者ページには ProfilePage（Person）を全員同じ項目で出力します（氏名・読み・写真のURL。架空データのあいだは出力しません）。未公開の動画や候補者の構造化データは出力しません。

## 検索する人に合わせた入口

| 検索の例 | 主な入口 | 読者が確認できること |
| --- | --- | --- |
| 高校生 選挙、18歳 選挙、初めての投票 | `/guides/high-school-election` | 投票資格、投票の流れ、政策を読む観点、18歳未満でもできる学び |
| つくば市 選挙、つくば市 選挙 投票所 | `/tsukuba/elections` | 選挙の種類、公式の日程・投票所・期日前投票・結果の確認先 |
| 2026 茨城県議会議員選挙 つくば市 | `/ibaraki-2026/tsukuba` | 対象選挙、日程を確認するガイドへの入口、8つの政策テーマ、掲載準備状況 |

トップの見える本文、ガイドカード、フッターから各入口へリンクし、ガイド同士と選挙ハブにも関連リンクを置きます。本文と対応する固有のtitle・description、正規URL、パンくずを出力します。meta keywordsや隠しテキストの追加、類似記事の量産は行いません。

ガイド内の制度・日程は自治体・選挙管理委員会の一次情報を確認し、本文から出典をたどれるようにします。記載日程が過去になった場合は、過去の選挙と明示するか最新の公式案内に更新してください。運営者の年齢・学校・実績など、確認していない属性を検索対策のために補いません。候補者本人の回答が公開できた段階で、[掲載手順](seo-publication.md)に沿って独自の取材内容を充実させます。

方針の根拠は[GoogleのSEOスターターガイド](https://developers.google.com/search/docs/fundamentals/seo-starter-guide)。上位表示や反映時期の保証はなく、内容と検索意図が合っているかを公開後のデータで確かめます。

## 検索語ごとの受け皿と、冒頭の事実情報（2026-12-08）

43キーワードの検索結果の分析（「オシセン総合改善案」2026-12-08）を受けた変更です。足りなかったのは、検索語ごとの受け皿ページと、ページ冒頭の事実情報（日付・定数・場所）でした。

| 検索の例 | 入口 | 置いたもの |
| --- | --- | --- |
| 茨城県議選、茨城県議会議員選挙 2026 | `/ibaraki-2026` | 選挙概要表、32選挙区と定数の一覧、2つの選挙区ハブへの入口 |
| ボートマッチ 県議会議員選挙、政策 比較 | `/ibaraki-2026/votematch` | ボートマッチの説明（点数・順位は出さない）、8問の一覧、`/diagnosis` への入口 |
| 候補者 比較 表 | `/ibaraki-2026/<選挙区>/answers` | `/answers` と同じ比較表を、選挙区名つきの見出し・固定URLで |
| つくば 期日前投票 イーアス、土浦市 投票所 | `/tsukuba/elections`・`/tsuchiura/elections` | 期日前投票所の表、当日の投票時間、持ち物、今回の注意点 |
| 土浦市 選挙 結果、茨城県議選 つくば市 結果 | `/ibaraki-2026/<選挙区>/results` | 開票の日時・場所。結果は選管発表を書き写してから表示 |

どのページも同じ順で、冒頭の要点（3行）→ 選挙概要表 → 本文 → よくある質問 → 次に読む → 出典・確認日、を置きます。

- **事実情報の正本は `lib/election-facts.ts`。** 日程・定数・期日前投票所・開票の日時と場所・公式ページのURLをここにだけ書き、各ページはここから出します。出典は茨城県選挙管理委員会と、つくば市・土浦市の公式発表だけです。公式ページが更新されたら照合し直し、`ELECTION_FACTS_CHECKED_ON` を更新します（画面の「確認日」と構造化データの `dateModified` が同じ値になります）。
- **県の資料で確かめられない数字は書きません。** 県全体の立候補者数は、県の公式資料に記載が見つからなかったため載せていません（報道の数字は使わない）。無投票の「定数の合計18」は、県の定数表と「無投票」表示の10選挙区からの合計です。
- **よくある質問は `lib/election-faq.ts`。** 質問文は検索で使われる言い方に寄せ、答えは1〜2文で言い切ります。答えの数字は `lib/election-facts.ts` の値だけを使い、画面とFAQPage構造化データに同じ文を出します。
- **候補者の年齢は選挙区ハブの表に入れていません。** 県選管の一覧に年齢がなく、全員を同じ公的な出典で確かめられないためです（候補者カードの年齢は従来どおり）。
- **構造化データ：** Organization は全ページ共通（ルートのレイアウト）、WebSite はトップ、BreadcrumbList は「オシセン > 茨城県議選2026 > 選挙区 > …」、FAQPage はよくある質問のあるページ、WebPage（dateModified）は出典・確認日のあるページ。VideoObject は従来どおり出しません（動画をサイトに埋め込んでいないため）。
- **開票結果の入れ方**は `lib/election-results.ts` の冒頭に書いてあります。発表のとおりに書き写し、表は立候補届出順のまま。人数・当選者数・出典に漏れがあると、画面は「開票前」のままになります（`node --test tests/election-facts.test.ts` で確かめる）。

反映後は、新しいページ（`/ibaraki-2026`、`/ibaraki-2026/votematch`、結果・比較表の4本）と、改修した選挙区ハブ・投票ガイドを Search Console のURL検査から登録リクエストします。

## 候補者名・選挙区名での検索（2026-12-07）

Search Consoleの30日分（11/7〜12/6）で、検索クリックの78%が候補者ページ、見えている検索語のほとんどが候補者名でした。一方、選挙区名の検索では一覧ではなく特定の候補者のページが出ていました。原因は、選挙区ごとの候補者一覧に固有URLがなく（`/candidates` は画面内の切り替え）、選挙区ハブから候補者ページへのリンクもなかったことです。次のように直しています。

- 選挙区ハブ（`/ibaraki-2026/tsukuba`・`/ibaraki-2026/tsuchiura`）に、届出順の候補者一覧（`#candidates`）を初回HTMLで出す。候補者ページのパンくずと「◯◯選挙区の候補者一覧」から戻れる。
- 候補者ページのtitleに読みを添える（届出名がひらがなだけで読みと同じなら繰り返さない）。descriptionは全員同じ文面。
- 候補者ページに「選挙管理委員会の公開情報」を全員同じ項目で出す（`lib/public-records.ts`）。回答や動画がない候補者のページも空にしないための欄で、県選管の候補者一覧・選挙公報へのリンクと、候補者が県選管に届け出たアドレスを載せる。

特定の候補者だけを検索向けに手厚くすることはしません。項目・文面・出典は全員同じにし、違いが出るのは届出の内容そのものだけにします。候補者ごとの検索数は内部の記録にとどめ、対外発信には使いません。

訪問の計測は Vercel Web Analytics だけです（[data-and-privacy.md](data-and-privacy.md)）。GA4は入れていません。

## Search Consoleと本番反映

2026-09-24に `oshisen.com` のドメインプロパティへのアクセスと登録済み状態を確認しました。確認時点でサイトマップの送信は0件です。ドメイン登録のやり直しやDNS変更は不要です。

1. 修正をVercel Productionへ反映する（ビルド: `npm run build:vercel`）。
2. `https://www.oshisen.com/robots.txt` がAllow、`/sitemap.xml` が200で19件の正規URLを返すことを確認する（候補者情報が未掲載の時点）。トップ等にnoindex/X-Robots-Tagが残っていないか確認する。
3. Search Consoleのサイトマップへ `https://www.oshisen.com/sitemap.xml` を送信する。
4. `/`、`/guides/high-school-election`、`/tsukuba/elections`、`/ibaraki-2026/tsukuba` のURL検査で「公開URLをテスト」。取得可能・インデックス許可・ユーザー指定canonicalを確認してインデックス登録をリクエストする。
5. 公開日を記録し、数週間単位で検索パフォーマンスを前期間と比較する。上記のURLと「高校生」「つくば」「県議」などのクエリで絞り、表示回数・クリック・CTR・平均掲載順位を見る。再送信を繰り返しても処理は早まりません。

「リダイレクトがあります」「適切なcanonicalのある代替ページ」は正規URLが正しければ正常です。「クロール済み・未登録」は技術設定だけで解消を保証できないため、対象URLの本文・重複・内部リンクを確認します。Googleが登録する時期は指定できません。

通常の訪問集計と研究の操作記録は分離したままです。新規テーマページは `/ibaraki-2026/tsukuba/issues/[theme]` にまとめ、個別の関心テーマやクエリ文字列を外部集計へ送りません。

## 検証

`npm run build:vercel` → `npm run test:vercel` で実際のHTTPレスポンス、19ページの固有title/description・canonical・index可否、除外ページ、プレビュー、サイトマップと各URLの整合、JSON-LD、404、転送を検証します。選挙ガイドの本文・公式出典・内部リンクが初回HTMLに含まれることも確認します。Sites互換性は `npm run build` → `npm test`、型・Lintは `npm run typecheck` と `npm run lint` で確認します。

2026-09-24の実装確認では、両ビルド、単体135件、Vercel HTTP 17件、Sitesルート10件、型検査とLintが成功しました。Chromeの390px幅で選挙ハブ・公共交通詳細・質問台帳に横方向のはみ出しがないこと、ページ移動と台帳アンカー、WebPロゴの読み込みを確認しています。本番への反映・サイトマップ送信・Googleの公開URLテストは別工程です。

2026-10-08のガイド追加では、両ビルド、単体135件、Vercel HTTP 19件、Sitesルート11件、型検査とLintが成功しました。Chromeでホームから高校生ガイド、つくば市ガイドへの移動と目次リンクを確認し、390px幅で両ガイド・ホームに横方向のはみ出しがないことを確認しています。本番の読み取り確認では既存17ページのサイトマップと主要ページのindex許可は正常でした。この変更のデプロイ、Search Consoleの送信・登録リクエストは未実施です。

参考: [Googleのnoindex仕様](https://developers.google.com/search/docs/crawling-indexing/block-indexing)、[正規URL](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls)、[再クロールの依頼](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl)、[Organization](https://developers.google.com/search/docs/appearance/structured-data/organization)、[パンくず](https://developers.google.com/search/docs/appearance/structured-data/breadcrumb)。
