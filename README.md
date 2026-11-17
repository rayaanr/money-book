# Money Book on Cloudflare

Your loans are saved in your Cloudflare account (Workers KV). Only your email can open the app or read the data.

You need Node.js installed. Run every command inside this folder.

## 1. Create the storage

```
npx wrangler login
npx wrangler kv namespace create LOANS
```

The second command prints an `id`. Paste it into `wrangler.toml` in place of `PASTE_YOUR_KV_ID_HERE`.

## 2. Deploy the app

```
npx wrangler deploy
```

It prints your app's address, something like `https://loan-book.yourname.workers.dev`.

The app opens at that address, but it won't load or save any loans yet. Until step 4 is done, the data storage refuses every request.

## 3. Lock it to your email (Cloudflare Access)

1. Go to **one.dash.cloudflare.com** (Zero Trust).
   - The first time, pick a team name.
   - Choose the **Free** plan.
2. Go to **Access → Applications → Add an application → Self-hosted**. Fill in:
   - **Application domain:** your app's address from step 2, for example `loan-book.yourname.workers.dev`.
   - **Session duration:** **1 month**. This is how often you'll be asked to sign in again.
3. Add a policy:
   - **Action:** Allow
   - **Include → Emails:** your email address
4. Under login methods, keep **One-time PIN**. Cloudflare will email you a code when you sign in.
5. Save. Then open the application's **Overview** and copy its **Application Audience (AUD) Tag**.
6. Find your **team domain**. It's under **Settings → Custom Pages** and looks like `https://yourteam.cloudflareaccess.com`.

## 4. Finish the setup

In `wrangler.toml`:

- Put your team domain into `TEAM_DOMAIN`.
- Put your AUD tag into `POLICY_AUD`.

Then deploy again:

```
npx wrangler deploy
```

## 5. Load your loans

1. Open your app's address.
2. Enter your email and type in the code Cloudflare sends you.
3. Open the **Loans** tab, then Settings → **Import backup** and pick `my-loans-backup.json`.

Your loans are now saved to your account. Every other device you sign in on shows the same list.

## Install on your phone

- **Android:** tap **Install app**.
- **iPhone:** in Safari, tap **Share**, then **Add to Home Screen**.

## Good to know

- **Signing in:** you enter an email code about once a month per device. You can change this with Session duration in step 3.
- **Offline:** changes save on the phone and upload when you're back online.
- **Signing out:** the button removes the list from that device. Your saved copy in Cloudflare stays.
- **Updating the app later:** run `npx wrangler deploy`. It stamps a new service-worker version automatically, so phones pick up the update.
- **Cost:** your loan book is tiny, so this stays within Cloudflare's free tier.

## Salary (home) and Loans (`/loans`)

The **Salary** page is the home screen (`/`) and tracks monthly pay from each source (a company or client).

- **USDT sources** record the amount as-is. No conversion.
- **Rupee sources** can have EPF/ETF deducted. Set the rates per source (default 8% / 12% / 3%). Each payment keeps the rates it was saved with, and you can change a single payment's rates in its sheet.
- Salary data is stored separately from loans (KV key `salary:<email>`), with its own backup in Settings.
