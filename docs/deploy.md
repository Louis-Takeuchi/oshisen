# 公開と検証の手順

本番は Vercel（Next.js）です。同じコードを vinext でもビルドでき、ルートの自動検査にはそのビルド結果（`dist/`）を使います。

## Vercelで公開する

このリポジトリは **Vercel用のNext.js** と、既存の **Sites用のvinext** の両方に対応しています。
アプリの画面とデータは共通です。Vercelへの公開操作は手動で行ってください。

1. Vercelで `Louis-Takeuchi/oshisen` をImportする。
2. Production Branchは `main`、Root Directoryはリポジトリのルート（未指定）にする。
3. Framework Presetは **Next.js**、Node.js Versionは **24.x** を選ぶ。
4. Build Commandは `npm run build:vercel`、Install Commandは `npm ci`。`vercel.json` に設定済みです。
5. Output Directoryは **Next.jsの既定値のまま**。`dist` や `public` に変更しない。
6. Deployする。追加のAPIキー・DB・環境変数は不要です（候補者へのメッセージ送信機能を公開するときだけ、[messages.md](messages.md) の保存先と環境変数が必要です）。

独自ドメインが決まったら、必要に応じて環境変数 `SITE_URL=https://公開ドメイン` をProductionだけに設定して再デプロイします。
未設定時の正規URL・共有画像・サイトマップは `https://www.oshisen.com` を使います。Preview URLを正規URLにはせず、Vercel Previewはnoindexを維持します。設定例は `.env.example` にあります。
既存のSitesの閲覧制限はVercelには引き継がれません。Vercel側の公開範囲・Deployment Protectionを確認してください。

```sh
npm ci
npm run dev:vercel
# 本番相当のビルド・配信チェック（公開操作は行いません）
npm run build:vercel
npm run test:vercel
# 本番相当のサーバーを自分で開く場合
npm run start:vercel
```

ローカルとVercelのビルドを揃えるため、Next.js標準のWebpackビルドを明示しています。
VercelにCloudflare Workerの `worker/index.ts` や `dist/` を指定する必要はありません。
設定の根拠：[VercelのNext.js対応](https://vercel.com/docs/frameworks/full-stack/nextjs)、[vercel.jsonの設定](https://vercel.com/docs/project-configuration/vercel-json)。

### 訪問計測を有効にする

`@vercel/analytics` を組み込み済みです。既存サイトを作り直したり、APIキーやデータベースを追加したりする必要はありません。
すでにサイトを公開していても、計測コードを反映した新しいデプロイが必要です。公開操作は手動で行ってください。

1. 既存のVercelプロジェクトの **Analytics / Web Analytics** を開き、有効化されていることを確認する。
2. この変更を含むコードをProductionにデプロイする。PreviewやSites、ローカルでは集計しません。
3. シークレットウィンドウ等で公開サイトのトップURLを直接開き、数ページ移動する。DNT/GPCが有効なブラウザでは集計されません。
4. 約30秒待ち、VercelのAnalyticsでProductionの訪問数・閲覧数を確認する。表示されない場合は停止設定、広告ブロック、対象の環境・期間、Vercel側の有効化状態を確認する。

有効化条件はサーバー側の `NODE_ENV === "production"` かつ `VERCEL_ENV === "production"` です。
`VERCEL_ENV` はVercelのシステム環境変数を使います。通常は手入力不要ですが、未設定の場合はプロジェクトの環境変数設定にある **Automatically expose System Environment Variables** を確認して再デプロイしてください。
初期設定では集計が有効ですが、`/privacy#visitor-analytics` からこのブラウザで停止できます。
実際にデータが届いたかの確認は、更新後の本番デプロイで行います。
公式手順：[Vercel Web Analyticsの導入](https://vercel.com/docs/analytics/quickstart)。

## Sitesでの開発と共通検証

Node.js 22.13以降が必要です。

```sh
npm ci
npm run dev
npm run lint
npm run typecheck
npm run build
npm test
```

`npm test` のルート検査は直前の `dist/` を使います。コード変更後は先にビルドしてください。
回答照合・保存・行動記録はNodeのテスト、ページは配信用WorkerへのHTTPリクエストで検証します。
以前の診断フローではブラウザ操作も確認しています。今回の研究対応版は、下記の自動テスト・型検査・両配信環境のビルドで確認します。新しい画面のブラウザ操作確認は別途必要です。
本番だけ画面移動が失敗する問題を防ぐため、ブラウザの起動コードと遅延読み込みする画面移動処理を分離し、生成コードの回帰検査も行います。
Vercel用は `npm run test:vercel` がNext.jsの本番サーバーを一時起動し、全ページ・404・アイコン・共有画像・配信用設定を検査します。
両ビルドが生成するルート型の競合を避けるため、`npm run typecheck` はNext.jsのルート型を再生成してから型検査します。
ファビコン類の再生成は `npm run icons:generate`。元画像は `public/brand-icon.png` で、ユーザー提供の正方形のSNSアイコン全体を使います。絵柄を切り取らず、正方形に縦横比を保って収めます。サイト内の横長ロゴは `public/brand-logo.png` です。
`sharp` で16・32・48px入りのICO、180pxのAppleアイコン、192・512pxのPNGへ変換します。サイズ変換に外部フォント・画像サービス・APIキーは不要です。アイコンを差し替えたら再生成し、`app/layout.tsx` と `public/site.webmanifest` のアイコンURLの版（現在 `sns-1`）も揃えて更新してください。

2026-09-14時点で `npm audit --omit=dev` の実行時依存関係は既知の脆弱性0件です。
既存のSites用ツール等の開発用依存関係には監査警告が残っています。今回、既存配信環境を大きく変更する一括更新は行っていません。
