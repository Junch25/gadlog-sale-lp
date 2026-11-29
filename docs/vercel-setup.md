# Vercel で GADGETLOG セール LP を公開する

Netlify 無料枠超過のため、本番ホスティングを **Vercel** に切り替えます。  
GitHub 連携の Continuous Deploy を使い、**`VERCEL_TOKEN` は不要**です（Actions にトークンを入れない運用）。

- リポジトリ: https://github.com/Junch25/gadlog-sale-lp  
- 提案プロジェクト名: **`gadlog-sale-lp`**  
- 想定本番 URL: `https://gadlog-sale-lp.vercel.app`（初回デプロイ後にダッシュボードで確定）  
- 公開ディレクトリ: **`public/`**（`vercel.json` の `outputDirectory`）

## 1. GitHub リポジトリを Import（初回のみ）

1. https://vercel.com/new を開く（Vercel にログイン）
2. **Import Git Repository** → GitHub の **`Junch25/gadlog-sale-lp`** を選ぶ  
   - 出てこない場合は **Adjust GitHub App Permissions** でリポジトリを許可
3. **Project Name** は `gadlog-sale-lp`（他サイトと被らなければそのまま）
4. **Framework Preset:** Other / そのまま（フレームワークなし）
5. **Root Directory:** リポジトリ直下（`.` / 空）のまま
6. **Build and Output Settings**
   - **Build Command:** 空（または Override して空）
   - **Output Directory:** `public`（`vercel.json` にも書いてあるが、UI でも確認）
   - **Install Command:** 空でよい（静的配信のみ）
7. **Environment Variables:** サイト公開には不要（Creators API は GitHub Actions 側）
8. **Deploy** をクリック

デプロイ完了後、ダッシュボードに表示される `*.vercel.app` URL を控える。

## 2. 本番ブランチと自動デプロイ

1. プロジェクト → **Settings** → **Git**
2. **Production Branch** を **`main`** にする
3. GitHub への Push / PR で Preview / Production が動くことを確認  
   - `main` への push → Production  
   - PR → Preview Deployment

`scripts/update-deals.mjs` が `main` に HTML を push すると、そのまま Vercel が再デプロイします。

## 3. OG / Twitter 絶対 URL（初回デプロイ後）

HTML の `og:url` / `og:image` / `twitter:image` は、想定ドメイン  
`https://gadlog-sale-lp.vercel.app` をプレースホルダとして入れています。

初回デプロイで **別の `*.vercel.app` になった場合**、またはカスタムドメインを付けた場合:

1. `public/index.html` とルート `index.html` の 3 箇所を実際の本番オリジンに合わせて更新  
2. `main` にマージ（または直接 push）→ Vercel が再公開  
3. [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) などでキャッシュを再取得

確認例:

```bash
curl -sL https://gadlog-sale-lp.vercel.app/ | rg 'og:url|og:image|gadlog-deploy-marker'
```

## 4. カスタムドメイン（任意）

1. プロジェクト → **Settings** → **Domains**
2. ドメインを追加し、表示どおり DNS（CNAME / A）を設定
3. 発行後、上記 OG URL をそのドメインに合わせる

## 5. Netlify 側を止める（推奨）

無料枠超過・二重課金 / 古い本番のまま残るのを防ぐため:

1. https://app.netlify.com/ → **gadlog-sale-lp**
2. **Project configuration** → **General** → **Status badges / Danger zone** 付近、または **Build & deploy**
3. **Stop builds** / サイトを **Pause** / または GitHub 連携を解除  
4. 必要なら後でサイト削除（バックアップ不要なら）

レガシー手順（Netlify 本番が止まったときの応急）は [netlify-production-cd.md](./netlify-production-cd.md) に残していますが、**新規公開は Vercel** です。

## 6. エージェント / CLI でプロジェクトを作れない場合

この環境に Vercel ログイン（`vercel whoami`）や `VERCEL_TOKEN` がないときは、**ダッシュボードの Import が唯一の作成手段**です。  
リポジトリ側の `vercel.json`・README・本ドキュメントをマージしたうえで、上記「1. Import」をユーザーがクリックすれば完了します。
