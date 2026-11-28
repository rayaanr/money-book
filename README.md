# Money Book

A private money tracker you run on your own Cloudflare account. It has two pages:

- **Salary** (`/`, the home screen): monthly pay from each company or client, with EPF/ETF for rupee salaries.
- **Loans** (`/loans`): money you've lent, who owes you what, and repayments.

It installs on your phone and computer as an app, works offline, and keeps every device in sync. Your data lives in your Cloudflare account (Workers KV), and only the email addresses you allow can open it. A personal setup fits within Cloudflare's free plan.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/rayaanr/Money-Book)

## Set it up

### 1. Deploy

Click **Deploy to Cloudflare** above and follow the prompts. Cloudflare copies this project to your GitHub account, creates the data storage for you, and deploys the app. Every time you push to that copy, Cloudflare deploys the update.

When it's done you get your app's address, something like `https://loan-book.yourname.workers.dev`.

The app opens at that address, but it won't load or save anything yet. Until step 3 is done, the data API refuses every request.

<details>
<summary>Deploying by hand instead</summary>

You need Node.js. Run these inside the project folder:

```
npx wrangler login
npx wrangler kv namespace create LOANS
```

Put the `id` the second command prints into `wrangler.toml` under `[[kv_namespaces]]`, then:

```
npx wrangler deploy
```

</details>

### 2. Lock it to your email (Cloudflare Access)

1. Go to **one.dash.cloudflare.com** (Zero Trust).
   - The first time, pick a team name.
   - Choose the **Free** plan.
2. Go to **Access → Applications → Add an application → Self-hosted**. Fill in:
   - **Application domain:** your app's address from step 1, for example `loan-book.yourname.workers.dev`.
   - **Session duration:** **1 month**. This is how often each device asks you to sign in again.
3. Add a policy:
   - **Action:** Allow
   - **Include → Emails:** your email address
4. Under login methods, keep **One-time PIN**. Cloudflare emails you a code when you sign in.
5. Save. Then open the application's **Overview** and copy its **Application Audience (AUD) Tag**.
6. Find your **team domain**. It's under **Settings → Custom Pages** and looks like `https://yourteam.cloudflareaccess.com`.

### 3. Connect the app to Access

In the Cloudflare dashboard, open **Workers & Pages → your Worker → Settings → Variables and secrets** and add two **Text** variables:

| Name | Value |
| --- | --- |
| `TEAM_DOMAIN` | your team domain, e.g. `https://yourteam.cloudflareaccess.com` |
| `POLICY_AUD` | your AUD tag |

Select **Deploy** to save them. They live in the dashboard rather than in `wrangler.toml`, and `keep_vars = true` keeps them in place on every later deploy.

### 4. Open it

1. Open your app's address.
2. Enter your email and type in the code Cloudflare sends you.
3. Already have data? Open Settings → **Import backup** and pick your backup file.

Every device you sign in on now shows the same data.

## Install on your phone

- **Android:** tap **Install app**.
- **iPhone:** in Safari, tap **Share**, then **Add to Home Screen**.

## Syncing between devices

- Changes save on the device instantly and upload to your account in the background.
- An open app checks for changes from your other devices every 30 seconds, and whenever you switch back to it.
- Offline, changes stay on the device and upload when you're back online. Failed uploads retry by themselves.
- If two devices change data at the same time, the app combines both. Something deleted on one device can come back from the other.
- **If you're signed out**, the app tells you straight away with a dialog and a red banner, and the installed app gets a badge on its icon. Until you tap **Sign in again**, changes are only on that device. Don't tap **Sign out** to fix this: signing out removes the data stored on that device, including changes that haven't uploaded yet.

## Updating

- Push to `main` and Cloudflare deploys it (Workers Builds). Each deploy gives the app a new version, so installed apps update by themselves the next time they open.
- Every other branch and pull request gets its own preview link. Previews use a separate, empty data store, so they can never change your real data.
- Deploying by hand still works: `npx wrangler deploy`.

## Good to know

- **Your data:** stored in Workers KV in your account. Loans are under `book:<email>` and salary under `salary:<email>`, so each allowed email gets its own books.
- **Backups:** Settings → **Export backup** downloads your salary, your loans, or both as a file.
- **Signing out:** removes the data from that device. Your copy in Cloudflare stays.
- **Cost:** a personal money book is tiny, so this stays within Cloudflare's free plan.

## Salary

- **USDT sources** record the amount as-is. No conversion.
- **Rupee sources** can have EPF/ETF deducted. Set the rates per source (default 8% / 12% / 3%). Each payment keeps the rates it was saved with, and you can change a single payment's rates in its sheet.
- Take-home is the basic salary minus your EPF share.

## Working on the code

There's no build step and no framework: the pages are plain HTML, CSS and JavaScript in `public/`, and `src/worker.js` is the data API. `CLAUDE.md` describes how the pieces fit together.

```
npx wrangler dev    # runs locally on http://localhost:8787
```

Locally there's no Cloudflare Access sign-in, so the app shows as signed out and saves in the browser only. Cloud sync can only be tested on a deployed copy or a preview.
