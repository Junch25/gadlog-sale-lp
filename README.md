# GADGETLOG セールまとめ LP

常設のガジェットセールまとめページ（Amazon アソシエイト）。

- **Live:** https://gadlog-sale-lp.netlify.app
- **Design rules:** see project design doc (checked_at, no absolute performance claims, affiliate `tag=gvlog46-22`)

## Local site

```bash
# static
python3 -m http.server 8765 --bind 127.0.0.1 --directory public
```

Publish directory for Netlify is `public/` (root `index.html` is kept in sync).  
**Deploy:** Netlify ↔ GitHub continuous deploy publishes `main` pushes automatically (no Netlify token needed in Actions).

If the apex URL stays on an old build while Deploy Previews are current, follow **[docs/netlify-production-cd.md](docs/netlify-production-cd.md)** (unlock / Trigger deploy / auto-publish). Quick check:

```bash
curl -sL https://gadlog-sale-lp.netlify.app/ | rg 'gadlog-deploy-marker|card-media-shot|電源タップ'
```

## Creators API auto-update

Twice daily during sale ops, GitHub Actions runs `scripts/update-deals.mjs` which:

1. Calls Amazon **Creators API** (`SearchItems` + `GetItems`) on marketplace `www.amazon.co.jp`
2. Searches scoped gadget/PC categories (storage, PC parts, PC peripherals, plus audio/power/phones/e-readers kept on the LP). This is **not** a dump of every Amazon.jp sale ASIN — Creators `SearchItems` is keyword-scoped.
3. Builds affiliate URLs with **`tag=gvlog46-22`** (`/dp/{ASIN}` only — never `/s?` search URLs)
4. **Merges** new ASINs into the existing `PRODUCTS` list (dedupe — existing cards are never truncated by `--max-total`)
5. Updates `checked_at` on the page
6. Writes `public/index.html` and root `index.html`
7. Commits and **pushes to `main`** → Netlify rebuilds via GitHub integration

### Prerequisite (Amazon)

Creators API (PA API via Creators API) requires Associates enrollment **and at least 10 qualifying sales in the past 30 days**. If registration fails for that reason, earn qualifying sales first, then generate credentials in Associates Central.

Docs: https://affiliate.amazon.co.jp/creatorsapi/docs/en-us/introduction

### Security notes (static LP)

- Client search/filters escape product fields before `innerHTML`; affiliate `href`s are allowlisted to `https://(www.)amazon.co.jp/…`.
- External links use `rel="noopener noreferrer"` (Amazon CTAs also `sponsored`).
- Netlify headers (`netlify.toml`): `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and a CSP that still allows this page’s inline CSS/JS (`script-src` is `'unsafe-inline'` only — no `'self'` — so Netlify’s edge-injected badge HUD script cannot load).
- Creators API credentials stay in GitHub Actions secrets / local `.env` (gitignored). Affiliate tag remains `gvlog46-22`.

### Required GitHub Actions secrets

**Never commit these values. Never paste them into chat.**  
Repo → Settings → Secrets and variables → Actions:

| Secret | Description |
|---|---|
| `CREATORS_CREDENTIAL_ID` | Creators API Credential ID (Client ID) from Associates Central |
| `CREATORS_CREDENTIAL_SECRET` | Creators API Credential Secret (Client Secret) |
| `CREATORS_CREDENTIAL_VERSION` | Credential version string (FE examples: `3.3` LWA or `2.3` Cognito — use the value shown when you create credentials) |
| `CREATORS_PARTNER_TAG` | Associate partner tag for JP (this store: `gvlog46-22`) |

No `NETLIFY_*` secrets are required. Optional local-only env: `CREATORS_MARKETPLACE` (default `www.amazon.co.jp`).

### Cron (JST)

Workflow file: [`.github/workflows/update-deals.yml`](.github/workflows/update-deals.yml)  
(Mirror kept at [`docs/github-actions-update-deals.yml`](docs/github-actions-update-deals.yml).)

| JST | UTC cron |
|---|---|
| ~09:00 | `0 0 * * *` |
| ~21:00 | `0 12 * * *` |

Also runnable via **Actions → Update GADGETLOG deals → Run workflow** after the workflow file exists.

### Local commands

```bash
npm install

# No credentials → dry-run with mock ASINs + docs/dry-run-sample.json
node scripts/update-deals.mjs --dry-run

# Live (export secrets in your shell; do not commit them)
export CREATORS_CREDENTIAL_ID=...
export CREATORS_CREDENTIAL_SECRET=...
export CREATORS_CREDENTIAL_VERSION=...
export CREATORS_PARTNER_TAG=gvlog46-22
node scripts/update-deals.mjs
```

Flags: `--max-new=80` (default), `--max-total=500` (default soft cap; never drops below the current catalog size).

### Design constraints enforced by the script

- Always rewrite `checked_at` to the run’s JST time
- Notes stay “who / when” oriented (no absolute performance claims)
- Affiliate links always include `tag=gvlog46-22` on `/dp/{ASIN}` paths only
- Existing products are kept; only **new** ASINs are appended (up to `--max-new`)
- Do not request `offersV2.listings.savingBasis` as a Creators resource (invalid enum → 400); saving basis arrives nested under `offersV2.listings.price`

## Stack

- Static HTML/CSS/JS (no framework)
- Node.js updater via `amazon-creator-api-sdk`
- Netlify production hosting (GitHub continuous deploy)
