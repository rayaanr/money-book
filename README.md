<div align="center">

<img src="public/icons/icon-192.png" width="88" alt="Money Book icon">

# Money Book

**A private salary and loan tracker that runs on your own Cloudflare account.**

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/rayaanr/Money-Book)

![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-installable-5A0FC8?logo=pwa&logoColor=white)
![No build step](https://img.shields.io/badge/build-none-555)

</div>

## Features

- **Salary**: monthly pay per company or client, in USDT or rupees with EPF/ETF.
- **Loans**: who owes you what, repayments, and totals in Rs and USD.
- **Syncs across devices**: works offline and warns you the moment you're signed out.
- **Private**: data stays in your Cloudflare KV, and only emails you allow can sign in.
- **Free**: fits within Cloudflare's free plan.

## Setup

**1. Deploy.** Click **Deploy to Cloudflare** above. You'll get an address like `loan-book.you.workers.dev`.

**2. Add a login.** In [Cloudflare Zero Trust](https://one.dash.cloudflare.com), go to **Access → Applications → Add → Self-hosted**:

- **Domain:** your app's address
- **Session duration:** 1 month
- **Policy:** Allow, with your email under **Include → Emails**

Then copy the app's **AUD tag**, and your team domain (`https://yourteam.cloudflareaccess.com`) from **Settings → Custom Pages**.

**3. Connect them.** In your Worker, go to **Settings → Variables and secrets**, add these two text variables, and select **Deploy**:

| Variable | Value |
| --- | --- |
| `TEAM_DOMAIN` | `https://yourteam.cloudflareaccess.com` |
| `POLICY_AUD` | your AUD tag |

Until both are set, the app opens but refuses to load or save data.

**4. Install it.** Open the address and sign in with your email code. On iPhone, tap **Share → Add to Home Screen**. On Android, tap **Install app**.

## Good to know

> [!WARNING]
> If the app says you're signed out, tap **Sign in again**, not **Sign out**. Signing out deletes the data stored on that device, including changes that haven't synced yet.

- Pushes to `main` deploy automatically. Other branches get a preview link that uses separate, empty storage.
- Back up your data from **Settings → Export backup**.

## Development

```sh
npx wrangler dev   # http://localhost:8787
```

The pages are plain HTML, CSS and JavaScript in `public/`, and `src/worker.js` is the data API. Locally there's no sign-in, so the app runs as signed out and saves in the browser only. [`CLAUDE.md`](CLAUDE.md) explains how the code fits together.
