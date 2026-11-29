# Vercel で GADGETLOG セール LP を公開する（Next.js）

本番ホスティングは **Vercel**（Next.js App Router）。  
GitHub 連携の Continuous Deploy を使い、**`VERCEL_TOKEN` は不要**です（Actions にトークンを入れない運用）。

- リポジトリ: https://github.com/Junch25/gadlog-sale-lp  
- 提案プロジェクト名: **`gadlog-sale-lp`**  
- 想定本番 URL: `https://gadlog-sale-lp.vercel.app`（初回デプロイ後にダッシュボードで確定）  
- **Root Directory:** リポジトリ直下（Next アプリのルート。**`public` 静的だけを Output にしない**）  
- **Framework Preset:** Next.js（自動検出）

## 1. GitHub リポジトリを Import（初回のみ）

1. https://vercel.com/new を開く（Vercel にログイン）
2. **Import Git Repository** → GitHub の **`Junch25/gadlog-sale-lp`** を選ぶ  
   - 出てこない場合は **Adjust GitHub App Permissions** でリポジトリを許可
3. **Project Name** は `gadlog-sale-lp`（他サイトと被らなければそのまま）
4. **Framework Preset:** **Next.js**（自動で出る想定）
5. **Root Directory:** リポジトリ直下（`.` / 空）のまま  
   - 旧静的構成の **Output Directory = `public` は使わない**（Next がビルド成果物を出す）
6. **Build and Output Settings**（通常はデフォルトのまま）
   - **Build Command:** `next build`（または空＝フレームワーク既定）
   - **Output Directory:** 空／Next 既定（`.next`）。**`public` を指定しない**
   - **Install Command:** `npm install` / `npm ci`（既定で可）
7. **Environment Variables:** サイト公開には不要（Creators API は GitHub Actions 側）
8. **Deploy** をクリック

デプロイ完了後、ダッシュボードに表示される `*.vercel.app` URL を控える。

### すでに静的（Output=`public`）で Import 済みの場合

Vercel プロジェクト → **Settings** → **General** → **Build & Development Settings**:

1. Framework Preset を **Next.js** に変更  
2. Output Directory の Override を外す（または空）  
3. Build Command を Next 既定（`next build`）に戻す  
4. **Save** → **Deployments** から最新 `main` を Redeploy  

`vercel.json` は `framework: "nextjs"` のみ（静的 `outputDirectory: public` は削除済み）。

## 2. 本番ブランチと自動デプロイ

1. プロジェクト → **Settings** → **Git**
2. **Production Branch** を **`main`** にする
3. GitHub への Push / PR で Preview / Production が動くことを確認  
   - `main` への push → Production  
   - PR → Preview Deployment

`scripts/update-deals.mjs` が `data/products.json` を更新して `main` に push すると、Vercel が Next を再ビルドします。

## 3. OG / Twitter 絶対 URL（初回デプロイ後）

`lib/products.ts` の `SITE_URL`（および metadata 経由の `og:url` / `og:image` / `twitter:image`）は、想定ドメイン  
`https://gadlog-sale-lp.vercel.app` をプレースホルダとして入れています。

初回デプロイで **別の `*.vercel.app` になった場合**、またはカスタムドメインを付けた場合:

1. `lib/products.ts` の `SITE_URL` を実際の本番オリジンに合わせて更新  
2. `main` にマージ（または直接 push）→ Vercel が再公開  
3. [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) などでキャッシュを再取得

確認例:

```bash
curl -sL https://gadlog-sale-lp.vercel.app/ | rg 'og:url|og:image|GADGETLOG'
```

## 4. カスタムドメイン（任意）

1. プロジェクト → **Settings** → **Domains**
2. ドメインを追加し、表示どおり DNS（CNAME / A）を設定
3. 発行後、上記 `SITE_URL` をそのドメインに合わせる

## 5. Netlify 側を止める（推奨）

無料枠超過・二重課金 / 古い本番のまま残るのを防ぐため:

1. https://app.netlify.com/ → **gadlog-sale-lp**
2. **Stop builds** / サイトを **Pause** / または GitHub 連携を解除  
3. 必要なら後でサイト削除（バックアップ不要なら）

レガシー手順は [netlify-production-cd.md](./netlify-production-cd.md) に残していますが、**新規公開は Vercel + Next.js** です。`netlify.toml` は LEGACY のまま残しています。

## 6. エージェント / CLI でプロジェクトを作れない場合

この環境に Vercel ログイン（`vercel whoami`）や `VERCEL_TOKEN` がないときは、**ダッシュボードの Import が唯一の作成手段**です。  
リポジトリ側の Next.js 構成・`vercel.json`・README・本ドキュメントをマージしたうえで、上記「1. Import」をユーザーがクリックすれば完了します。
