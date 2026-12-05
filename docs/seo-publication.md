# 候補者ページ・インタビューのSEOデータ

## 候補者

候補者ページ（`/candidates/[id]`）は、入力シートで `approved=TRUE` になった行から生成します。`candidate_id` がそのまま固定URLになるので、名前の変更に合わせてIDを変えないでください。

タイトルと説明文は `app/candidates/[id]/page.tsx` で、氏名・選挙区・選挙名から作ります。共有画像は `public/share/candidate-<id>.png` です（`npm run share-images:generate -- --candidates`）。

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
