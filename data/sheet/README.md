# 掲載データの取り込み（オシセン 掲載データ入力シート → サイト）

データの正本は Google スプレッドシート
**「オシセン 掲載データ入力シート（2026茨城県議選）」**（オシセンフォルダ）です。
大屋さんが入力し、竹内が以下の手順でサイトに取り込みます（手で打ち込まない）。

## 日常の反映手順（告示後は毎日18時に1回）

1. 大屋さんから「反映お願い」の連絡を受ける（17時までの入力分が対象）。
2. シートの各タブを「ファイル → ダウンロード → カンマ区切り（.csv）」で書き出し、
   このフォルダに **タブ名そのまま** で保存する：
   - `questions.csv` / `explainers.csv` / `candidates.csv` / `policy_answers.csv`
   - `background_answers.csv` / `corrections.csv` / `videos.csv`
   - ※ `news` タブはサイト側の `lib/news.ts` で管理する（取り込み対象外）
3. `npm run data:import` を実行 → `lib/generated/sheet-data.ts` が再生成される。
   - **approved=TRUE の行だけ**が出力される。FALSE に戻せば次の反映で消える（掲載停止）。
   - `caution`・`internal_note`・`note` などの運営用メモ列は出力されない。
   - `questions` の文言は一字一句そのまま取り込まれる。
4. 候補者の写真：Drive「議員顔写真」フォルダの原本（移動・改名しない）を手元にコピーし、
   `npm run photo:import -- <写真ファイル> <candidate_id>` で取り込む。
   `public/candidates/<candidate_id>.jpg`（正方形800px・縮小済み）ができるので、
   そのファイル名をシート candidates タブの `photo_filename` に登録する。
   写真がない候補者は `photo_filename` を空のままにする（行は落とさず「写真なし」の枠で出る）。
5. 候補者ページのシェア画像：`npm run share-images:generate -- --candidates`
   （質問カードを作り直すときは `npm run share-images:generate`）。
6. `npm test && npm run typecheck && npm run build` で確認してデプロイする。

## 12/4（告示日）：デモから実データへの切り替え（仕様 v1.1 第8章）

サイトの画面は告示後版（入口の2択・候補者一覧・ショート動画の枠）になっている。
いまビルドに入っているのは架空データ（候補者A〜D）で、全ページ上部に「デモ表示中」の帯が出る。

1. 17:00以降、つくば市・土浦市の公式の届出一覧で届出番号・氏名・党派・掲載順を照合する。
2. シート側で candidate_id が仮ID（`tmp-…`）から「選挙区-届出番号」
   （例 `tsukuba-01`）へ付け直され、approved=TRUE になっていることを確認する。
   仮IDのまま approved=TRUE の行があると `npm run data:import` は失敗する。
   取材していない人が届け出た場合も、写真なし・未回答・動画なしで行を作る。
3. 上の反映手順をそのまま実行する（CSV書き出し → `npm run data:import` → 写真 → シェア画像）。
   `data:import` で実データになると「デモ表示中」の帯が消え、公開状況の
   「[N]人 掲載中」「[N]本 公開中」もシートの件数から出る。
4. 動画URLは videos タブ（candidate_id・video_type・youtube_url・approved）から。
   video_type は `本編`（`フル動画`・`main` でも可）／`1分間フラッシュ`／`人となり`／`政策` で、
   1本ずつ別行にする。候補者ごとにこの順で並ぶ。
   URLなし・approved=FALSE の動画はリンクを出さず、1本もなければ「動画なし」と表示される。
   確認できたものから追記して、取り込みをやり直せばよい（例：本人確認待ちの動画が公開されたとき）。
5. 再生リストは選挙区ごと（`lib/talk-links.ts` の `TALK_PLAYLIST_URLS`）。
   トップの「02 対談動画を見る」カードで選挙区を選ぶと、その再生リストが別タブで開く。
6. `npm run build && npm test && npm run typecheck` のあと、プレビューで両選挙区の表示を確認し、
   成人の公開担当者が本番を切り替える。

## 設問ごとの解説ショート動画（仕様 v1.1 第4章）

- シート questions タブに `short_video_id`（YouTubeの動画IDかURL）・`short_seconds`・
  `short_transcript`・`short_approved` の列を足す。`short_approved=TRUE` の設問だけ、
  /questions の質問文の下に「60秒でわかる」の行が出る。列がない・FALSE・空なら行ごと出ない。
- 全設問をまとめて消すスイッチ：`lib/question-shorts.ts` の `SHOW_QUESTION_SHORTS` を
  `false` にして再デプロイする。
- 表示だけ先に確かめたいとき：`node scripts/import-sheet-data.mjs --fixtures --shorts`
  （P01 に公開サンプル動画が入る）。確認後は `npm run data:fixtures` か `npm run data:import` で戻す。

## 架空データでの動作確認

- `npm run data:fixtures` → 候補者A〜D（2選挙区）の架空データが
  `lib/generated/sheet-data.ts` に入り、全画面をローカルで確認できる。
- 架空データのあいだは、全ページ上部に「デモ表示中」の帯が出て、候補者ページは
  検索に載らない。実データを公開するときは必ず `npm run data:import` で切り替える
  （`generatedDataSource` が `"sheet"` になり、帯が消える）。

## コミットのルール

- このフォルダのCSVは **`questions.csv` 以外コミットしない**（.gitignore 済み）。
  explainers の下書きや候補者の実データ・運営メモを、公開リポジトリに
  置かないための措置。サイトに出る内容は `lib/generated/sheet-data.ts`
  （approved のみ・メモ列なし）としてコミットされる。

## 竹内側で埋める残り

- **H01〜H04・F01の設問文の原文**：候補者送付版の質問票から
  `lib/candidates2026.ts` の `backgroundItems` の `text` に転記する
  （転記までは候補者ページに見出しだけが出る）。
- **候補者ページのシェア画像**：12/4の取り込み後に
  `npm run share-images:generate -- --candidates` で生成してコミットする。

## SNS流入（UTM）の計測

- SNSに貼るリンクには `?utm_source=instagram&utm_campaign=（投稿名）` を付ける。
- 計測（Vercel Web Analytics）には utm_source / utm_medium / utm_campaign /
  utm_content / utm_term の5項目だけを通し、他のクエリ・回答内容・個人を特定
  できる情報は送らない（lib/visitor-analytics.ts）。
- 初回に1度だけ確認：本番URLに `?utm_source=test&utm_campaign=utm-check` を
  付けて開き、Vercelのダッシュボード（Analytics → フィルタ）でUTMが見えるか
  確かめる。

## 12/12 18時〜投票終了

新規掲載・更新は行わない。例外は誤り・権利問題による緊急の非表示
（大屋さん連絡・堀下さん承認 → approved=FALSE → 随時反映）のみ。

## 12/14以降（アーカイブ表示）

`lib/site-phase.ts` の `sitePhase` を `"archive"` に変える（1行）。
候補者情報・動画・回答の全ページ上部にアーカイブ文言が出る。
ページは2030年12月31日まで公開を続ける。
