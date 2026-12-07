# 候補者ページ・インタビューのSEOデータ

## 候補者

候補者ページ（`/candidates/[id]`）は、入力シートで `approved=TRUE` になった行から生成します。`candidate_id` がそのまま固定URLになるので、名前の変更に合わせてIDを変えないでください。

タイトルと説明文は `app/candidates/[id]/page.tsx` で、氏名（読みつき）・選挙区・選挙名から作ります。文面は全員同じで、候補者ごとに書き分けません。共有画像は `public/share/candidate-<id>.png` です（`npm run share-images:generate -- --candidates`）。

### 県選管の公開情報（`lib/public-records.ts`）

候補者ページの「選挙管理委員会の公開情報」と、選挙区ハブの候補者一覧の出典です。入力シートではなくこのファイルで管理します（県選管の資料が正本で、運営が書き換える内容ではないため）。

- `filedCandidateRecords`：県選管「候補者の氏名及び党派別の一覧」の氏名・ふりがな・党派・「候補者のウェブサイト等のアドレス」。アドレスは一覧に印字されたとおりに書き、届出がない人は `null`（画面は「届出なし」）。
- `districtPublicDocuments`：選挙区ごとの候補者一覧PDF・選挙公報PDFのURL。
- `PUBLIC_RECORDS_CHECKED_ON`：県選管の資料と照合した日。資料が差し替わったら照合し直して更新する。
- `altNames`（任意）：届出名と別の表記。本人が公開の場で使っていることを確認できた表記だけを入れる。報道にしか出てこない表記は入れない。入れると、候補者ページの「ほかの表記」・説明文・構造化データに同じ形で出る。2026-12-07時点では全員空（選挙公報の表記は全員、届出名と同じ）。

シートの氏名・ふりがな・党派がこのファイルと食い違うと `tests/public-records.test.ts` が失敗します。どちらが正しいかを県選管の資料で確かめてから直してください。報道や検索で見つけたリンク・経歴を、ここや候補者ページに足すことはしません（全員を同じ出典で扱うため）。本人から直接確認できた公式リンクは、従来どおりシートの `url_official` などに入れます。

架空データ（`npm run data:fixtures`）で動かしている間は、候補者ページを検索に載せず、候補者用の共有画像も使いません。SEOのために架空の候補者・回答・動画を追加することはしません。

## Podcast・本人インタビュー

`InterviewEpisode` は、研究用の `InterviewDocument` を変更せず、公開エピソード単位の情報を保持する型です。

| 項目                                | 内容                                     |
| ----------------------------------- | ---------------------------------------- |
| `id` / `candidateId`                | 固定エピソードID・候補者ID               |
| `title` / `description`             | 実際の内容に即したタイトルと説明         |
| `publicationStatus` / `publishedAt` | 下書き・公開状態と公開日（`YYYY-MM-DD`） |
| `youtubeUrl` / `audioUrl`           | 公開済み原音の実URL                      |
| `thumbnailUrl` / `durationSeconds`  | 承認済み画像と実際の再生時間             |
| `transcriptUrl` / `transcript`      | 文字起こしのURL、開始秒・終了秒付き本文  |
| `chapters`                          | 見出し・開始秒・対応する共通質問ID       |
| `blockIds`                          | 承認済みの取材ブロックへの参照           |
| `seo`                               | 任意のタイトル・説明・共有画像の上書き   |

エピソードごとのページはまだありません。`publishedInterviewEpisodes` に登録するだけではページは生成されません。

将来エピソードページを実装するときは、既存の `getPublishableInterviewBlocks()` による原音・文脈・本人・公開の確認を維持し、全文文字起こしとチャプターも実際の録音に照合してください。研究ファイルの検証と公開エピソードの編集は別です。

現時点で `VideoObject` は出力しません。一般公開され、ページ上で実際に視聴できる動画と確認済みの公開日・サムネイルが揃ってから実装します。未収録・非公開動画用のダミーURLや構造化データは使いません。

検証：`node --test tests/interviews.test.ts tests/research-study.test.ts`

## ロゴの配信サイズ

`components/site/brand-logo.tsx` は共有ヘッダー・フッターとトップのロゴを `<picture>` で表示します。対応ブラウザでは `public/brand-logo.webp` を使い、PNGをフォールバックとして残します。元画像・アイコン・表示寸法・alt・CSSは変更しません。優先する画像は eager/high priority で読み込み、PNGを別途preloadして二重取得しないようにします。

再生成は `node scripts/generate-logo-webp.mjs`。承認済みの `public/brand-logo.png` 全体を縦横比・透明部分を維持して幅1080px、WebP品質90で変換します。切り抜き・再描画・元ファイルの上書きは行いません。
