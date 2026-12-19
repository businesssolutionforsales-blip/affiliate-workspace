const SB_URL = Deno.env.get("SUPABASE_URL") || "";
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") || "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-autopilot-cron",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};
const reply = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: CORS });
const adminHeaders = () => ({
  apikey: SERVICE_KEY,
  Authorization: "Bearer " + SERVICE_KEY,
  "Content-Type": "application/json",
});
async function db(path, method = "GET", body = null, prefer = "return=representation") {
  const headers = adminHeaders();
  if (body !== null) headers.Prefer = prefer;
  const response = await fetch(SB_URL + "/rest/v1/" + path, {
    method,
    headers,
    body: body === null ? undefined : JSON.stringify(body),
  });
  const raw = await response.text();
  if (!response.ok) throw new Error("database_" + response.status + ": " + raw.slice(0, 240));
  return raw ? JSON.parse(raw) : null;
}
async function sha256(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((x) => x.toString(16).padStart(2, "0")).join("");
}
function sameSecret(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
async function isCronAuthorized(req) {
  const token = req.headers.get("x-autopilot-cron") || "";
  if (token.length < 32 || token.length > 256) return false;
  const rows = await db("affiliate_autopilot_runtime?key=eq.cron_secret_sha256&select=value&limit=1");
  if (!rows?.[0]?.value) return false;
  return sameSecret(await sha256(token), rows[0].value);
}
async function getUserId(req) {
  const authorization = req.headers.get("authorization") || "";
  const token = authorization.replace(/^Bearer\s+/i, "");
  if (!token || !ANON_KEY) return null;
  const response = await fetch(SB_URL + "/auth/v1/user", {
    headers: { apikey: ANON_KEY, Authorization: "Bearer " + token },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return null;
  const user = await response.json();
  return user?.id || null;
}
function clean(value, max = 240) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}
function privateV4(address) {
  const p = address.split(".").map(Number);
  if (p.length !== 4 || p.some((x) => !Number.isInteger(x) || x < 0 || x > 255)) return true;
  const [a, b, c] = p;
  return a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 192 && b === 0 && (c === 0 || c === 2)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113);
}
function privateV6(address) {
  const value = address.toLowerCase();
  if (value.startsWith("::ffff:")) {
    const mapped = value.slice(7);
    if (mapped.includes(".")) return privateV4(mapped);
    return true;
  }
  const first = parseInt(value.split(":")[0] || "0", 16);
  return !(first >= 0x2000 && first <= 0x3fff) || value.startsWith("2001:db8:");
}
async function assertPublicUrl(url) {
  if (url.protocol !== "https:" || url.port || url.username || url.password) throw new Error("unsafe_url");
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (!/^([a-z0-9-]+\.)+[a-z]{2,63}$/.test(host) ||
      host === "localhost" || host.endsWith(".local") || host.endsWith(".internal") ||
      host.endsWith(".test") || host.endsWith(".invalid") || host.endsWith(".example")) {
    throw new Error("unsafe_host");
  }
  const a = await Deno.resolveDns(host, "A").catch(() => []);
  const aaaa = await Deno.resolveDns(host, "AAAA").catch(() => []);
  if (!a.length && !aaaa.length) throw new Error("dns_unavailable");
  if (a.some(privateV4) || aaaa.some(privateV6)) throw new Error("private_address");
}
function decodeEntities(value) {
  return value.replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(0x10ffff, Number(n))))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(Math.min(0x10ffff, parseInt(n, 16))));
}
function attrs(tag) {
  const out = {};
  for (const match of tag.matchAll(/([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
    out[match[1].toLowerCase()] = decodeEntities(match[2] ?? match[3] ?? match[4] ?? "");
  }
  return out;
}
function productObjects(value, output) {
  if (Array.isArray(value)) {
    for (const item of value) productObjects(item, output);
    return;
  }
  if (!value || typeof value !== "object") return;
  if (value["@graph"]) productObjects(value["@graph"], output);
  const types = [value["@type"]].flat().map((x) => String(x).toLowerCase());
  if (types.includes("product")) output.push(value);
  for (const key of ["mainEntity", "itemListElement"]) {
    if (value[key]) productObjects(value[key], output);
  }
}
function parsePage(html, status, finalHost) {
  const meta = {};
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const a = attrs(match[0]);
    const key = clean(a.property || a.name || "").toLowerCase();
    if (key) meta[key] = a.content || "";
  }
  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? clean(decodeEntities(titleMatch[1].replace(/<[^>]+>/g, " ")), 160) : "";
  const products = [];
  for (const match of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { productObjects(JSON.parse(match[1]), products); } catch {}
  }
  const product = products[0] || {};
  const offer = [product.offers].flat()[0] || {};
  const priceSpec = [offer.priceSpecification].flat()[0] || {};
  const excerpt = clean(
    html.replace(/<(script|style|noscript|svg|nav|footer|header)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<\/(p|h[1-4]|li|blockquote|button)>/gi, " ")
      .replace(/<[^>]+>/g, " ").replace(/\s+/g, " "),
    1400,
  );
  return {
    status,
    finalHost,
    name: clean(product.name || meta["og:title"] || title, 160),
    description: clean(product.description || meta["og:description"] || meta.description, 700),
    price: clean(offer.price || offer.lowPrice || priceSpec.price || meta["product:price:amount"], 40),
    currency: clean(offer.priceCurrency || priceSpec.priceCurrency || meta["product:price:currency"], 10),
    excerpt,
  };
}
async function readLimited(response, limit = 900000) {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = "", size = 0;
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    size += part.value.byteLength;
    if (size > limit) {
      const remaining = Math.max(0, limit - (size - part.value.byteLength));
      text += decoder.decode(part.value.slice(0, remaining), { stream: true });
      await reader.cancel().catch(() => {});
      break;
    }
    text += decoder.decode(part.value, { stream: true });
  }
  return text + decoder.decode();
}
async function fetchPage(rawUrl) {
  let current = new URL(rawUrl);
  for (let hop = 0; hop <= 3; hop++) {
    await assertPublicUrl(current);
    const response = await fetch(current.href, {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(12000),
      headers: {
        "User-Agent": "AffiliateWorkspace/3.0 (public offer metadata checker)",
        "Accept": "text/html,application/xhtml+xml",
      },
    });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      await response.body?.cancel().catch(() => {});
      if (!location || hop === 3) throw new Error("redirect_limit");
      current = new URL(location, current);
      continue;
    }
    const status = response.status;
    const type = response.headers.get("content-type") || "";
    if (!response.ok || !/html|xhtml/i.test(type)) {
      await response.body?.cancel().catch(() => {});
      return { status, finalHost: current.hostname, name: "", description: "", price: "", currency: "", excerpt: "" };
    }
    const html = await readLimited(response);
    return parsePage(html, status, current.hostname);
  }
  throw new Error("redirect_limit");
}
async function registrySnapshot(offer) {
  if (!offer.registry_slug) {
    return { rate: offer.commission_rate || "", cookie: offer.cookie_days ?? null, missing: false };
  }
  try {
    const params = new URLSearchParams({
      q: offer.name.slice(0, 90),
      limit: "12",
      offset: "0",
      include_description: "true",
      sort: "relevance",
    });
    const response = await fetch("https://openaffiliate.dev/api/programs?" + params, {
      redirect: "error",
      signal: AbortSignal.timeout(7000),
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return { rate: offer.commission_rate || "", cookie: offer.cookie_days ?? null, missing: false };
    const data = await response.json();
    const item = Array.isArray(data.programs) ? data.programs.find((x) => x.slug === offer.registry_slug) : null;
    if (!item) return { rate: offer.commission_rate || "", cookie: offer.cookie_days ?? null, missing: true };
    const commission = item.commission || {};
    return {
      rate: clean(typeof commission === "string" ? commission : commission.rate || "", 120) || offer.commission_rate || "",
      cookie: Number.isInteger(Number(item.cookieDays)) ? Number(item.cookieDays) : offer.cookie_days ?? null,
      missing: false,
    };
  } catch {
    return { rate: offer.commission_rate || "", cookie: offer.cookie_days ?? null, missing: false };
  }
}
function goodStatus(status) {
  return Number(status) >= 200 && Number(status) < 400;
}
function valueOf(value) {
  if (value === null || value === undefined || value === "") return "";
  return String(value).slice(0, 160);
}
function compare(previous, current) {
  if (!previous) return [];
  const changes = [];
  for (const key of ["price", "currency", "name", "finalHost", "rate", "cookie"]) {
    const before = valueOf(previous[key]), after = valueOf(current[key]);
    if (before && after && before !== after) changes.push({ kind: key, before, after });
  }
  const beforeExcerpt = valueOf(previous.excerpt).slice(0, 500);
  const afterExcerpt = valueOf(current.excerpt).slice(0, 500);
  if (beforeExcerpt && afterExcerpt && beforeExcerpt !== afterExcerpt) {
    changes.push({ kind: "excerpt", before: "Previous page copy", after: "Updated page copy" });
  }
  if (previous.missingRegistry === false && current.missingRegistry === true) {
    changes.push({ kind: "registry", before: "Listed", after: "Not found" });
  }
  return changes;
}
async function processOffer(offer) {
  const started = Date.now();
  let snapshot = null, error = "";
  try {
    const [page, registry] = await Promise.all([
      fetchPage(offer.url),
      registrySnapshot(offer),
    ]);
    snapshot = {
      ...page,
      rate: registry.rate,
      cookie: registry.cookie,
      fee: offer.fee,
      missingRegistry: registry.missing,
      url: offer.url,
      at: new Date().toISOString(),
    };
    if (!goodStatus(page.status)) error = "HTTP " + page.status;
  } catch (e) {
    error = clean(e?.message || "Check failed", 220);
    snapshot = {
      status: 0,
      finalHost: "",
      name: "",
      description: "",
      price: "",
      currency: "",
      excerpt: "",
      rate: offer.commission_rate || "",
      cookie: offer.cookie_days ?? null,
      fee: offer.fee,
      missingRegistry: false,
      url: offer.url,
      at: new Date().toISOString(),
    };
  }
  const previous = offer.last_snapshot || null;
  const isGood = goodStatus(snapshot.status);
  const wasGood = previous && goodStatus(previous.status);
  const events = [];
  if (!isGood && (!previous || wasGood || Number(offer.failure_count || 0) === 2)) {
    events.push({
      kind: "status",
      severity: snapshot.status === 404 || snapshot.status === 410 ? "critical" : "warning",
      title: "Offer page unavailable",
      detail: error || "HTTP " + snapshot.status,
      before_value: previous ? String(previous.status || "—") : "First check",
      after_value: String(snapshot.status || "Connection error"),
    });
  }
  if (isGood && previous && !wasGood) {
    events.push({
      kind: "recovered",
      severity: "info",
      title: "Offer page recovered",
      detail: "The public offer page is reachable again.",
      before_value: String(previous.status || "Unavailable"),
      after_value: String(snapshot.status),
    });
  }
  if (isGood) {
    for (const change of compare(previous, snapshot)) {
      const labels = {
        price: "Offer price changed",
        currency: "Offer currency changed",
        name: "Offer title changed",
        finalHost: "Offer destination changed",
        rate: "Commission terms changed",
        cookie: "Cookie duration changed",
        excerpt: "Offer page copy changed",
        registry: "Affiliate program listing changed",
      };
      events.push({
        kind: change.kind,
        severity: ["price", "rate", "cookie", "finalHost"].includes(change.kind) ? "warning" : "info",
        title: labels[change.kind] || "Offer changed",
        detail: change.before + " → " + change.after,
        before_value: change.before,
        after_value: change.after,
      });
    }
  }
  const failed = !isGood;
  const failureCount = failed ? Number(offer.failure_count || 0) + 1 : 0;
  const baseInterval = Number(offer.interval_minutes || 1440);
  const nextMinutes = failed
    ? Math.min(1440, baseInterval * Math.min(8, Math.pow(2, Math.max(0, failureCount - 1))))
    : baseInterval;
  const runRows = await db("affiliate_autopilot_runs", "POST", [{
    owner_id: offer.owner_id,
    offer_id: offer.id,
    status: failed ? "error" : "success",
    http_status: snapshot.status || null,
    duration_ms: Date.now() - started,
    changed_fields: events.map((x) => x.kind),
    snapshot,
    error: error || null,
  }]);
  const runId = runRows?.[0]?.id || null;
  if (events.length) {
    await db("affiliate_autopilot_alerts", "POST", events.map((event) => ({
      owner_id: offer.owner_id,
      offer_id: offer.id,
      run_id: runId,
      kind: event.kind,
      severity: event.severity,
      title: event.title,
      detail: event.detail,
      before_value: event.before_value || null,
      after_value: event.after_value || null,
    })));
  }
  await db(
    "affiliate_autopilot_offers?id=eq." + offer.id + "&owner_id=eq." + offer.owner_id,
    "PATCH",
    {
      last_checked_at: new Date().toISOString(),
      last_status: snapshot.status || null,
      last_error: error || null,
      last_snapshot: snapshot,
      failure_count: failureCount,
      next_check_at: new Date(Date.now() + nextMinutes * 60000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    "return=minimal",
  );
  return { offer_id: offer.id, status: failed ? "error" : "success", alerts: events.length };
}
async function processBatch(offers) {
  const queue = [...offers], results = [];
  await Promise.all(Array.from({ length: 3 }, async () => {
    while (queue.length) {
      const offer = queue.shift();
      try { results.push(await processOffer(offer)); }
      catch (e) { results.push({ offer_id: offer.id, status: "error", error: clean(e?.message || "Worker error", 180) }); }
    }
  }));
  return results;
}
function validOffer(input) {
  if (!input || typeof input !== "object") return null;
  const localId = clean(input.local_offer_id, 128);
  const name = clean(input.name, 160);
  const rawUrl = clean(input.url, 2048);
  let url;
  try { url = new URL(rawUrl); } catch { return null; }
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(localId) || !name ||
      url.protocol !== "https:" || url.port || url.username || url.password ||
      !/^([a-z0-9-]+\.)+[a-z]{2,63}$/i.test(url.hostname)) return null;
  const slug = clean(input.registry_slug, 120);
  if (slug && !/^[a-zA-Z0-9_-]+$/.test(slug)) return null;
  const interval = Number(input.interval_minutes);
  if (![60, 180, 360, 720, 1440, 2880].includes(interval)) return null;
  return {
    local_offer_id: localId,
    name,
    url: url.href,
    project_name: clean(input.project_name, 120),
    network: clean(input.network, 120),
    registry_slug: slug || null,
    commission_rate: clean(input.commission_rate, 120) || null,
    cookie_days: Number.isInteger(Number(input.cookie_days)) && input.cookie_days !== null ? Number(input.cookie_days) : null,
    fee: Number.isFinite(Number(input.fee)) && input.fee !== null ? Number(input.fee) : null,
    interval_minutes: interval,
    status: "active",
    next_check_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}
async function handleUserAction(action, body, ownerId) {
  if (action === "list") {
    const params = new URLSearchParams({
      owner_id: "eq." + ownerId,
      select: "id,local_offer_id,name,url,project_name,network,registry_slug,commission_rate,cookie_days,interval_minutes,status,next_check_at,last_checked_at,last_status,last_error,last_snapshot,failure_count",
      order: "created_at.desc",
      limit: "50",
    });
    const offers = await db("affiliate_autopilot_offers?" + params);
    const alertParams = new URLSearchParams({
      owner_id: "eq." + ownerId,
      select: "id,offer_id,kind,severity,title,detail,before_value,after_value,read_at,created_at",
      order: "created_at.desc",
      limit: "40",
    });
    const alerts = await db("affiliate_autopilot_alerts?" + alertParams);
    const runParams = new URLSearchParams({
      owner_id: "eq." + ownerId,
      select: "id,offer_id,status,http_status,duration_ms,changed_fields,error,created_at",
      order: "created_at.desc",
      limit: "30",
    });
    const runs = await db("affiliate_autopilot_runs?" + runParams);
    return { offers, alerts, runs };
  }
  if (action === "sync") {
    if (!Array.isArray(body.offers) || body.offers.length < 1 || body.offers.length > 25) {
      throw new Error("Select between 1 and 25 offers for cloud monitoring.");
    }
    const interval = Number(body.interval_minutes);
    if (![60, 180, 360, 720, 1440, 2880].includes(interval)) throw new Error("Invalid check interval.");
    const offers = body.offers.map(validOffer);
    if (offers.some((x) => !x)) throw new Error("One or more selected offers has an invalid URL or field.");
    const ids = offers.map((x) => x.local_offer_id);
    if (new Set(ids).size !== ids.length) throw new Error("Duplicate selected offer IDs.");
    const payload = offers.map((x) => ({ ...x, owner_id: ownerId, interval_minutes: interval }));
    const upsertParams = new URLSearchParams({ on_conflict: "owner_id,local_offer_id" });
    const saved = await db("affiliate_autopilot_offers?" + upsertParams, "POST", payload, "resolution=merge-duplicates,return=representation");
    const existing = await db("affiliate_autopilot_offers?owner_id=eq." + ownerId + "&select=id,local_offer_id,status");
    for (const item of existing || []) {
      if (!ids.includes(item.local_offer_id) && item.status !== "paused") {
        await db("affiliate_autopilot_offers?id=eq." + item.id + "&owner_id=eq." + ownerId, "PATCH", {
          status: "paused",
          updated_at: new Date().toISOString(),
        }, "return=minimal");
      }
    }
    return { saved: saved?.length || 0, paused: Math.max(0, (existing?.length || 0) - ids.length) };
  }
  if (action === "pause" || action === "resume") {
    const paused = action === "pause";
    await db("affiliate_autopilot_offers?owner_id=eq." + ownerId + "&status=eq." + (paused ? "active" : "paused"), "PATCH", {
      status: paused ? "paused" : "active",
      next_check_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }, "return=minimal");
    return { success: true, status: paused ? "paused" : "active" };
  }
  if (action === "run-now") {
    const ids = Array.isArray(body.offer_ids) ? body.offer_ids.filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 25) : [];
    const params = new URLSearchParams({
      owner_id: "eq." + ownerId,
      status: "eq.active",
      select: "*",
      order: "next_check_at.asc",
      limit: "25",
    });
    if (ids.length) params.set("id", "in.(" + ids.join(",") + ")");
    const offers = await db("affiliate_autopilot_offers?" + params);
    return { results: await processBatch(offers || []) };
  }
  if (action === "mark-read") {
    const ids = Array.isArray(body.alert_ids) ? body.alert_ids.filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 40) : [];
    if (!ids.length) return { updated: 0 };
    await db("affiliate_autopilot_alerts?owner_id=eq." + ownerId + "&id=in.(" + ids.join(",") + ")", "PATCH", {
      read_at: new Date().toISOString(),
    }, "return=minimal");
    return { updated: ids.length };
  }
  if (action === "delete-offer") {
    const id = String(body.offer_id || "");
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error("Invalid offer.");
    await db("affiliate_autopilot_offers?id=eq." + id + "&owner_id=eq." + ownerId, "DELETE", null, "return=minimal");
    return { success: true };
  }
  throw new Error("Unsupported action.");
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
  if (!SB_URL || !ANON_KEY || !SERVICE_KEY) return reply({ error: "server_not_configured" }, 503);
  try {
    const body = await req.json();
    const action = clean(body?.action, 40);
    const cron = action === "tick" && await isCronAuthorized(req);
    if (action === "tick") {
      if (!cron) return reply({ error: "unauthorized" }, 401);
      const params = new URLSearchParams({
        status: "eq.active",
        next_check_at: "lte." + new Date().toISOString(),
        select: "*",
        order: "next_check_at.asc",
        limit: "12",
      });
      const dueOffers = await db("affiliate_autopilot_offers?" + params);
      const results = await processBatch(dueOffers || []);
      return reply({ processed: results.length, results });
    }
    const ownerId = await getUserId(req);
    if (!ownerId) return reply({ error: "unauthorized" }, 401);
    const result = await handleUserAction(action, body || {}, ownerId);
    return reply(result);
  } catch (error) {
    const message = clean(error?.message || "request_failed", 260);
    return reply({ error: message }, 400);
  }
});
