# オシセン

2026年 茨城県議会議員選挙（12月13日投票）の **つくば市選挙区・土浦市選挙区** を対象にした、候補者の情報サービスです。公開サイトは https://www.oshisen.com です。

候補者全員に同じ10問を送り、その回答を一問ずつ見比べられるようにしています。あわせて、高校生の聞き手によるインタビュー動画「オシセン！トーク」で、本人が語った経験や判断の理由を紹介します。

## 守っている原則

- 候補者は、どの画面でも選挙区ごとの**立候補届出順**に並べます。一致度・閲覧数・五十音では並べ替えません。
- 政策の回答は**一問ずつ**照合します。総合一致率、候補者の順位、おすすめは作りません。
- 質問文は候補者に送った原文のまま掲載します。未回答を、過去の発言や推測で埋めません。

最初の2つは `tests/principles.test.ts` が検査します。原則に反する処理を書き足すと、テストが失敗します。運営の基準の全文は[中立性ポリシー](https://www.oshisen.com/neutrality)にあります。

## 構成

| 場所                          | 内容                                                     |
| ----------------------------- | -------------------------------------------------------- |
| `app/`                        | ページとAPI（Next.js App Router）                        |
| `components/`                 | 画面の部品。機能ごとのフォルダに分かれています           |
| `lib/`                        | データの定義と、画面に依存しない処理                     |
| `lib/generated/sheet-data.ts` | 入力シートから自動生成した掲載データ（手で編集しません） |
| `scripts/`                    | データの取り込み、写真・共有画像・アイコンの生成         |
| `tests/`                      | 単体テストと、ビルド結果へのHTTP検査                     |
| `documents/`                  | サイトで配布する文書の原本（候補者向け掲載規約）         |
| `docs/`                       | 開発・運用の文書                                         |

掲載データは一方向に流れます。

```text
入力シート（Google スプレッドシート）
  → CSV 書き出し（data/sheet/、Git 管理外）
  → npm run data:import
  → lib/generated/sheet-data.ts
  → lib/election2026.ts（質問）・lib/candidates2026.ts（候補者）
  → 各ページ
```

フォルダごとの詳しい説明とページの一覧は [docs/architecture.md](docs/architecture.md) にあります。

## 動かす

Node.js 22.13 以降が必要です。

```sh
npm ci
npm run dev:vercel     # 開発サーバー（Next.js）

npm run lint
npm run typecheck
npm run build && npm test                  # 単体テストとルート検査
npm run build:vercel && npm run test:vercel  # 本番と同じサーバーでの検査
```

手元で候補者データなしに動かすときは `npm run data:fixtures` で架空データを生成できます。架空データのままでは公開できません。

## 文書

| 文書                                                                           | 内容                                             |
| ------------------------------------------------------------------------------ | ------------------------------------------------ |
| [docs/architecture.md](docs/architecture.md)                                   | フォルダ構成、ページ一覧、importの決まり         |
| [data/sheet/README.md](data/sheet/README.md)                                   | 候補者データの取り込み手順（毎日の反映）         |
| [docs/operations.md](docs/operations.md)                                       | お知らせ・運営メンバー・問い合わせ先・規約の更新 |
| [docs/deploy.md](docs/deploy.md)                                               | Vercel での公開、訪問計測、ビルドと検証          |
| [docs/data-and-privacy.md](docs/data-and-privacy.md)                           | ブラウザに保存するもの、計測の範囲               |
| [docs/messages.md](docs/messages.md)                                           | 候補者へのメッセージ送信機能（未公開）           |
| [docs/seo.md](docs/seo.md)・[docs/seo-publication.md](docs/seo-publication.md) | 検索への公開の扱い                               |

`docs/requirements-v1.md`・`docs/research-design.md`・`docs/question-ledger.md`・`docs/interview-guide.md`・`docs/social-preview.md` は、企画・研究・制作の記録です。作成時点の内容で、現在の実装と異なる記述を含みます。

## ライセンスと利用条件

このリポジトリは、サイトの仕組みを誰でも確かめられるように公開しています。オープンソースライセンスではありません。

- 読む、GitHub上でForkする、手元で動かして確かめる、IssueやPull Requestを送る：許可は不要です。
- 改変の有無にかかわらず、デプロイして公開する、再配布する、別のサービスに組み込む：事前に info@oshisen.com へご相談ください。
- 名称・ロゴ・キャラクター「きくまる」、候補者の写真・回答・発言、掲載している文章・写真：利用できません。

条件の全文は [LICENSE](LICENSE)、対象ごとの範囲は [NOTICE.md](NOTICE.md) にあります。
