# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

**Money Book**: a personal PWA with two pages, Salary (home, `/`) and Loans (`/loans`). It runs on Cloudflare Workers with static assets. There is no build step, no package.json, no framework and no test suite. The pages are hand-written HTML with inline scripts, served as-is from `public/`.

## Commands

```
npx wrangler dev        # local server on :8787 with simulated KV
npx wrangler deploy     # deploy by hand (Worker name "loan-book"); normally a push to main deploys via Workers Builds
```

- Locally the API always returns 401, because there is no Cloudflare Access token. The app falls back to browser-only saving and shows "Your sign-in expired". UI work can be tested locally; cloud sync cannot.
- To syntax-check a page, extract its inline `<script>` and run `node --check`. For a stronger check, concatenate `core.js` + the page script + `app.js` and check the result: that catches the same name being declared twice across the three scripts, which breaks at runtime.
- For browser testing, Playwright can drive `wrangler dev`.

## Architecture

**Worker (`src/worker.js`)**
- Serves `public/` and handles only `GET`/`PUT /api/data`.
- Every API request must carry a valid Cloudflare Access login token. It's checked against the `TEAM_DOMAIN` / `POLICY_AUD` variables, and the email inside it is the user identity. Those two are set on the Worker in the Cloudflare dashboard, not in `wrangler.toml` (`keep_vars = true` keeps them across deploys); until both are set the API refuses everything.
- KV binding `LOANS` stores:
  - loans at `book:<email>`
  - salary at `salary:<email>`, selected with `?book=salary`
- Version history: the first `PUT` in each hour stores the record it replaces at `hist:<key>:<time>` for 30 days; `GET /api/history` lists them and `?id=` returns one.
- Saves use optimistic versioning. A `PUT` carries `{baseVersion, data}`; if another device saved first, the Worker answers 409 with the stored copy. The client then merges by object id (its own copy wins, tombstones drop deleted items) and retries.

**Three scripts per page, in this order. Order matters.**
1. **`public/core.js`** holds what both pages share:
   - helpers: `$`, `el`, the one Lucide icon set (`ICONS`, `svgIcon`), `avatarUrl`, `signInAgain`
   - `STORES`: each book's device storage key and API address (the only place they're written)
   - sheets (`openSheet`/`closeSheet`), `toast`, theme
   - cloud sync: `SYNC`, `persist`, `push`, `pull`, `setStatus`, all calls through `api()`
   - deletions: `persist()` records removed ids as tombstones (`TOMB`, synced as `_deleted`); `combine()` merges your account's copy with this device's so deleted items stay deleted
   - device saving deferred to idle time (`saveSoon`/`flushSave`)
   - `startBook()`, sign-out, app install

   It works out which data it's handling from `<html data-book="salary|loans">`. At call time it uses globals each page must define: `KEY`, `SEED`, `snapshot()`, `loadData()`, `render()`, and optionally `dataChanged()`. The loans page uses `dataChanged()` to clear its cached totals.
2. **The page's inline script** holds that page's state `S`, rendering and forms only. To change data: mutate `S`, call `persist()`, then `render()`.
3. **`public/app.js`** loads last and adds:
   - the confirm and choose sheets
   - the Export/Import backup flow, which can read or write the *other* page's data
   - stacked sheets with a back button
   - prerendering the other tab, and reloading once when a new app version arrives
   - the account card, and Earlier versions (`/api/history`)

   It wraps `window.openSheet` and `window.setStatus`. So shared functions in `core.js` must stay global `function` declarations (not `const`), and internal calls must use the bare global name, or the wrapping stops working.

**Other files**
- **`public/app.css`:** shared styles for both pages. Color tokens on `:root` have dark variants, both for the system setting and for a forced `data-theme`. It also holds the tab-switch animation between pages.
- **`public/sw.js`:** serves the app shell from a saved copy so it opens offline. Pages try the network first and fall back to that copy, saved under the keys `/index.html` and `/loans`. **Bump `VERSION` whenever any file in `public/` changes**, and add new files to `SHELL`.

**Data**
- **Salary** (`salary-book-v1`):
  - `sources`: `name`, `cur` (`USDT` or `Rs`), `epf`, `rates {emp, er, etf}`, plus optional extras such as logo, joined/left dates, payday and default amount.
  - `entries`: `sourceId`, `month` (YYYY-MM), `amount`, `date`, `note`, and `rates` on EPF payments.
  - USDT amounts are never converted. EPF is calculated on the basic salary: take-home = basic − your EPF share.
  - Each payment stores the rates it was saved with. A source's rates only set the default for new payments.
- **Loans** (`loan-book-v1`): `people`, `loans` (currency `Rs`/`USD`), `payments`.
- Device storage keys keep the `loan-book-v1*` / `salary-book-v1*` names, and the theme key is `loan-book-v1-theme`. Renaming them would wipe users' saved data and settings, so don't.

## Gotchas

- Cloudflare serves `/loans.html` at `/loans`; requesting `/loans.html` gets a 307 redirect. Link to the pages without the `.html` extension.
- Don't rename the Worker (`name = "loan-book"`): that changes the app's address and breaks the Cloudflare Access setup.
- More than one Claude session has edited this project at the same time. Before editing, re-read the files and check for recent changes.
