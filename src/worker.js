// Money Book API (loans and salary) on Cloudflare Workers.
// Static files (the app) are served from ./public. This Worker only answers /api/*.
// Every request must carry a valid Cloudflare Access login token, or it is refused.

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);

    const email = await verifyAccess(request, env);
    if (!email) return json({ error: "Not signed in" }, 401);

    // ?book=salary keeps the salary tracker in its own record; loans keep the original key.
    const key = (url.searchParams.get("book") === "salary" ? "salary:" : "book:") + email;

    if (url.pathname === "/api/data" && request.method === "GET") {
      const stored = await env.LOANS.get(key, "json");
      return json({ email, version: stored?.version || 0, data: stored?.data || null });
    }

    if (url.pathname === "/api/data" && request.method === "PUT") {
      const text = await request.text();
      if (text.length > 2_000_000) return json({ error: "Too large" }, 413);
      let body;
      try { body = JSON.parse(text); } catch { return json({ error: "Bad JSON" }, 400); }
      if (!body || !body.data || typeof body.data !== "object" || Array.isArray(body.data) || typeof body.baseVersion !== "number") {
        return json({ error: "Expected { baseVersion, data }" }, 400);
      }
      const stored = await env.LOANS.get(key, "json");
      const current = stored?.version || 0;
      // Another device saved first: send its copy back so the app can merge and retry.
      if (body.baseVersion !== current) return json({ version: current, data: stored?.data || null }, 409);
      // Version history: the first save in each hour keeps a copy of what it replaces, for 30 days.
      // The hour of the last copy is remembered on the record itself, so this costs no extra read.
      const hour = new Date().toISOString().slice(0, 13);
      let histHour = stored?.histHour;
      if (stored?.data && stored.histHour !== hour) {
        histHour = hour;
        await env.LOANS.put(`hist:${key}:${stored.updatedAt || hour}`, JSON.stringify(stored), {
          expirationTtl: HISTORY_DAYS * 86400,
          metadata: { version: stored.version, savedAt: stored.updatedAt || null, counts: counts(stored.data) },
        });
      }
      const next = { version: current + 1, updatedAt: new Date().toISOString(), histHour, data: body.data };
      await env.LOANS.put(key, JSON.stringify(next));
      return json({ version: next.version });
    }

    // GET /api/history lists earlier versions, newest first; ?id=<savedAt> returns one of them.
    if (url.pathname === "/api/history" && request.method === "GET") {
      const prefix = `hist:${key}:`;
      const id = url.searchParams.get("id");
      if (id) {
        const old = await env.LOANS.get(prefix + id, "json");
        return old ? json({ id, version: old.version, data: old.data }) : json({ error: "Not found" }, 404);
      }
      const items = [];
      let cursor;
      do {
        const page = await env.LOANS.list({ prefix, cursor });
        for (const k of page.keys) items.push({ id: k.name.slice(prefix.length), ...(k.metadata || {}) });
        cursor = page.list_complete ? null : page.cursor;
      } while (cursor);
      items.sort((a, b) => (a.id < b.id ? 1 : -1));
      return json({ versions: items });
    }

    return json({ error: "Not found" }, 404);
  },
};

const HISTORY_DAYS = 30;

// how many items each part of a book holds, e.g. { loans: 12, people: 7, payments: 30 }
function counts(data) {
  const out = {};
  for (const [k, v] of Object.entries(data || {})) if (k !== "_deleted" && v && typeof v === "object") out[k] = Object.keys(v).length;
  return out;
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
      "content-security-policy": "default-src 'none'; frame-ancestors 'none'",
    },
  });
}

/* ---------- Cloudflare Access token check ---------- */
// Checks the signed token Access attaches to every request, so the API stays locked
// even if someone reaches the Worker another way (for example the workers.dev address).
let certCache = { at: 0, keys: [] };

async function verifyAccess(request, env) {
  const team = (env.TEAM_DOMAIN || "").replace(/\/$/, "");
  const aud = env.POLICY_AUD;
  if (!team || !aud || team.includes("YOURTEAM")) return null; // not configured: refuse everything

  const token = request.headers.get("cf-access-jwt-assertion");
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  let header, payload;
  try {
    header = JSON.parse(b64urlText(parts[0]));
    payload = JSON.parse(b64urlText(parts[1]));
  } catch { return null; }

  const now = Math.floor(Date.now() / 1000);
  const auds = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!auds.includes(aud)) return null;
  if (payload.iss !== team) return null;
  if (!payload.exp || payload.exp < now) return null;

  // Cloudflare's signing keys are kept for an hour. A token naming a key we don't have refreshes them,
  // but at most once a minute, so made-up tokens can't make the Worker fetch the keys on every request.
  const stale = Date.now() - certCache.at > 3600_000;
  const unknownKid = !certCache.keys.some((k) => k.kid === header.kid);
  if (stale || (unknownKid && Date.now() - certCache.at > 60_000)) {
    const res = await fetch(team + "/cdn-cgi/access/certs");
    if (!res.ok) return null;
    certCache = { at: Date.now(), keys: (await res.json()).keys || [] };
  }
  const jwk = certCache.keys.find((k) => k.kid === header.kid);
  if (!jwk) return null;

  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5", key, b64urlBytes(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1])
  );
  if (!ok || !payload.email) return null;
  return String(payload.email).toLowerCase();
}

function b64urlBytes(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
function b64urlText(s) {
  return new TextDecoder().decode(b64urlBytes(s));
}
