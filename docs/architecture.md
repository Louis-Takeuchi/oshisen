# 構成

## フォルダ

### `app/`：ページとAPI

Next.js の App Router です。ページは部品を組み合わせるだけにして、処理は `lib/` と `components/` に置きます。

| パス                                                                                         | 内容                                                                         |
| -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `/`                                                                                          | 入口。選挙区を選んで質問に答えるか、動画を見るかを選ぶ                       |
| `/diagnosis`・`/questions`・`/results`                                                       | 選挙区を選び、候補者と同じ質問（選挙区ごとに8問）に7段階で回答して見直す     |
| `/issues`・`/q/[slug]`                                                                       | 質問の一覧と、1問ずつのページ。候補者の回答を届出順に並べる                  |
| `/candidates`・`/candidates/[id]`                                                            | 候補者の一覧と個別ページ                                                     |
| `/answers`                                                                                   | 選挙区の候補者全員の回答を、1問ずつ7段階の目盛りに名前で並べて見比べる       |
| `/compare`・`/saved`・`/interests`                                                           | 同じ選挙区の2人の比較、気になる候補の保存、知りたい質問の選択                |
| `/talk`・`/stories`                                                                          | インタビュー動画の一覧、インタビューの質問項目                               |
| `/tsukuba/elections`・`/tsuchiura/elections`                                                 | 市ごとの選挙案内（日程・投票所などの公式確認先）                             |
| `/ibaraki-2026/tsukuba`・`/ibaraki-2026/tsuchiura`                                           | 選挙区ごとの案内                                                             |
| `/guides/high-school-election`                                                               | 高校生のための選挙ガイド                                                     |
| `/news`・`/about`・`/neutrality`・`/method`・`/sources`・`/privacy`・`/policy-register`      | お知らせ、運営、中立性ポリシー、使い方、情報源、データの扱い、質問の版の記録 |
| `/research`                                                                                  | 研究の準備用の表示確認                                                       |
| `/candidates/[id]/message`・`/message-rules`・`/messages/stop`・`/admin/messages`・`/api/**` | 候補者へのメッセージ送信機能。未公開（[messages.md](messages.md)）           |

市ごとの選挙案内（`/tsukuba/elections` と `/tsuchiura/elections`）は、骨組みは同じですが別々のファイルです。市によって公式の案内の内容・用語・リンク先が違い、段落ごとに市ごとの文章が入るためです。

### `components/`：画面の部品

| フォルダ      | 内容                                                                                   |
| ------------- | -------------------------------------------------------------------------------------- |
| `site/`       | 全ページ共通の枠（ヘッダー・フッター）、ロゴ、パンくず、バナー、きくまる、問い合わせ先 |
| `home/`       | トップページ                                                                           |
| `questions/`  | 質問への回答、1問ずつのページ、7段階の表示、回答の保持（`question-session.ts`）        |
| `candidates/` | 候補者の一覧・個別・比較・保存、動画の一覧                                             |
| `elections/`  | 選挙区ごとの案内                                                                       |
| `messages/`   | 候補者へのメッセージ送信（未公開）                                                     |
| `research/`   | インタビューの質問項目、研究の表示確認                                                 |
| `about/`      | 運営メンバーの紹介                                                                     |
| `privacy/`    | データの削除、操作記録と訪問集計の設定                                                 |

### `lib/`：データの定義と処理

| ファイル                                                        | 内容                                                           |
| --------------------------------------------------------------- | -------------------------------------------------------------- |
| `generated/sheet-data.ts`                                       | 入力シートから自動生成した掲載データ。手で編集しない           |
| `election2026.ts`                                               | 質問、選挙区、7段階の尺度、利用者の回答の型                    |
| `candidates2026.ts`                                             | 候補者、回答、動画。**届出順の並びはここで決まる**             |
| `explainers.ts`・`question-levels.ts`・`question-shorts.ts`     | 質問の解説、やさしい表現への切り替え、解説ショート動画         |
| `talk-links.ts`                                                 | インタビュー動画（YouTube）への導線                            |
| `consideration.ts`                                              | 気になる候補・比較・知りたい質問のブラウザ内保存               |
| `comparison.ts`                                                 | 2人の比較：URLの解釈、届出順の並び、質問ごとの段階差と並び     |
| `site-phase.ts`                                                 | 告示前／公開中／アーカイブの切り替え（1行）                    |
| `project.ts`・`site-contact.ts`・`site-origin.ts`・`seo.ts`     | 対象の選挙、公式の連絡先、正規URL、検索向けの情報              |
| `news.ts`・`team.ts`                                            | お知らせ、運営メンバー                                         |
| `operation-log.ts`                                              | 任意の操作記録。同意した利用者のタブ内だけに残り、送信しない   |
| `visitor-analytics.ts`・`visitor-events.ts`                     | 訪問集計（Vercel Web Analytics）の可否と、送る6種類のクリック  |
| `interviews.ts`・`published-interviews.ts`・`research-study.ts` | インタビューの質問項目と、研究の表示確認                       |
| `messages/`                                                     | 候補者へのメッセージ送信（保存・暗号化・検証・メール）。未公開 |
| `safe-url.ts`                                                   | 外部リンクとして使ってよいURLかの確認                          |
| `publication-rules.json`                                        | 配布している掲載規約PDFの版・ページ数・検証用の値（自動生成）  |

ファイル名の `2026` は、この選挙のための定義であることを示します。次の選挙を扱うときに、選挙ごとのフォルダへ分けます。

## import の決まり

- `app/` と `components/` では、同じフォルダ内は `./x`、それ以外は `@/lib/x`・`@/components/site/x` のように `@/` で書きます。
- `lib/` の中、テスト、スクリプトは、拡張子つきの相対パス（`./election2026.ts`）で書きます。Node.js がそのまま実行するためで、Node.js は `@/` を解決しません。
- テストが直接読み込む `components/questions/question-session.ts` も、同じ理由で相対パスです。

## 2つのビルド

| コマンド                          | 使い道                                                                     |
| --------------------------------- | -------------------------------------------------------------------------- |
| `npm run build:vercel`（Next.js） | 本番。Vercel がこのコマンドでビルドする                                    |
| `npm run build`（vinext）         | `npm test` のルート検査が、このビルド結果（`dist/`）にHTTPリクエストを送る |

`npm run test:vercel` は、Next.js の本番サーバーを一時的に起動して全ページを検査します。

## テストの方針

- `tests/principles.test.ts`：届出順以外の並べ替えと、総合点・順位・おすすめを思わせる処理が増えていないかを検査します。例外は理由を書いて一覧に足します。
- `tests/post-filing.test.ts`・`tests/election2026.test.ts`：掲載データが届出順で欠けがないこと、質問文が原文のままであることを検査します。
- `tests/brand-theme.test.ts`：文字と背景のコントラスト比を検査します。
- `scripts/publication-rules.mjs`（ビルド前に実行）：配布している掲載規約PDFが提供原本と一致することを検査します。
