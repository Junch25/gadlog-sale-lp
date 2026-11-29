# Netlify production CD（レガシー / 応急）

> **本番ホストは Vercel に移行済み（または移行中）。** 新規セットアップは [vercel-setup.md](./vercel-setup.md)。  
> このページは古い Netlify apex が残っているときの応急手順です。可能なら Netlify のビルドを Pause / Stop してください。

サイト: [gadlog-sale-lp](https://app.netlify.com/projects/gadlog-sale-lp)  
旧本番: https://gadlog-sale-lp.netlify.app  
想定: GitHub `main` ↔ Netlify 連続デプロイ（`NETLIFY_AUTH_TOKEN` 不要）

`netlify.toml` の publish は **`public/`**（正しい）。Deploy Preview が新しくて apex だけ古い場合は、リポジトリ設定ではなく **本番デプロイのロック / 自動公開オフ** が原因であることが多い。

## いま本番が最新か確認

```bash
curl -sL https://gadlog-sale-lp.netlify.app/ | rg 'card-media-shot|Space Grotesk|電源タップ|gadlog-deploy-marker'
```

GitHub `main` と揃っていれば上記マーカーが出る。出ていなければ下の手順へ。

## ダッシュボード手順（日本語 UI でも同じ場所）

1. https://app.netlify.com/ にログイン → サイト **gadlog-sale-lp** を開く  
2. 左メニュー **Deploys**（デプロイ）  
3. 一覧のいちばん上（最新）を確認:
   - **Production** かつ GitHub `main` の最新 commit なら → その行のメニュー（⋯）→ **Publish deploy**（公開）  
   - 最新が Preview だけ / Production が古い → 次へ  
4. 画面右上 **Trigger deploy**（デプロイをトリガー）→ **Deploy site**（サイトをデプロイ）  
   - 可能なら **Clear cache and deploy site**（キャッシュをクリアしてデプロイ）  
5. 新しい Production デプロイが **Published** になるまで待つ（通常 1 分以内）  
6. もう一度上の `curl | rg` でマーカーを確認

### まだ古いとき — ロック / 自動公開

1. **Deploys** で現在の Production に **Locked**（ロック）バッジがないか見る  
2. ロックされていれば ⋯ → **Unlock**（ロック解除）→ 最新を **Publish deploy**  
3. **Project configuration**（プロジェクト設定）→ **Build & deploy** → **Continuous Deployment**  
   - **Production branch** = `main`  
   - **Stop builds** / builds disabled になっていないこと  
   - **Auto publishing** がオン（オフならオンに戻す）  
4. 同じ画面で GitHub リポジトリ `Junch25/gadlog-sale-lp` がリンクされていること。切れていれば **Link repository** し直す  

### それでもダメなとき

- Deploy log で `publish = public` と静的コピーが成功しているか確認  
- GitHub PR には Netlify Preview コメントが付くが、`main` の commit status が空のままなら、本番ブランチのビルドだけ止まっているサイン  

このリポジトリに `NETLIFY_AUTH_TOKEN` は不要。トークン無しの GitHub ↔ Netlify 連携を維持する。
