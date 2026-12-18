import { destination } from "./landing.js";
import { stats, uid, day, track } from "./model.js";
import { interval } from "./engine.js";
export const kinds = [
  "title",
  "text",
  "image",
  "video",
  "button",
  "bullets",
  "quote",
  "faq",
  "embed",
  "spacer",
];
export function safeURL(v) {
  const u = typeof v === "string" && destination(v);
  return u &&
    !/^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(
      u.hostname,
    )
    ? u.href
    : "";
}
export function pickVariant(variants, r = Math.random()) {
  let edge = 0;
  for (const v of variants) {
    edge += Number(v.weight);
    if (r * 100 < edge) return v;
  }
  return variants.at(-1);
}
export function publicConfig(v) {
  const clean = (s, n = 180) =>
    typeof s === "string" ? s.trim().slice(0, n) : "";
  const color = (s, d) => (/^#[a-f0-9]{6}$/i.test(s) ? s : d);
  if (
    !v ||
    !Array.isArray(v.variants) ||
    !v.variants.length ||
    v.variants.length > 8 ||
    !clean(v.name)
  )
    throw Error("config");
  const variants = v.variants.map((a) => {
    if (
      !Number.isInteger(a.weight) ||
      a.weight < 0 ||
      a.weight > 100 ||
      !/^[-a-zA-Z0-9]{1,50}$/.test(a.id) ||
      !Array.isArray(a.blocks) ||
      a.blocks.length > 40
    )
      throw Error("variant");
    const blocks = a.blocks.map((b) => {
      if (!kinds.includes(b.type)) throw Error("block");
      const url = ["video", "image", "button", "embed"].includes(b.type)
        ? safeURL(b.url)
        : "";
      if (["image", "video", "button", "embed"].includes(b.type) && !url)
        throw Error("url");
      const text = clean(b.text, 2500);
      if (!text && !["image", "video", "embed", "spacer"].includes(b.type))
        throw Error("text");
      return {
        type: b.type,
        text,
        url,
        align: ["left", "right", "center"].includes(b.align)
          ? b.align
          : "center",
        size: Math.max(12, Math.min(80, +b.size || 18)),
        mobile: Math.max(12, Math.min(52, +b.mobile || 16)),
        color: color(b.color, ""),
        hideMobile: !!b.hideMobile,
      };
    });
    if (
      !blocks.some((x) => ["button", "embed"].includes(x.type) && !x.hideMobile)
    )
      throw Error("cta");
    return { id: a.id, weight: a.weight, blocks };
  });
  if (
    new Set(variants.map((a) => a.id)).size !== variants.length ||
    variants.reduce((s, a) => s + a.weight, 0) !== 100
  )
    throw Error("weight");
  return {
    name: clean(v.name),
    ar: !!v.ar,
    variants,
    accent: color(v.accent, "#e60023"),
    bg: color(v.bg, "#101216"),
    ink: color(v.ink, "#ffffff"),
    font: ["serif", "sans-serif", "Cairo"].includes(v.font) ? v.font : "Cairo",
    width: Math.min(1100, Math.max(340, +v.width || 700)),
  };
}
export async function encodePage(input) {
  const bytes = new Uint8Array(
    await new Response(
      new Blob([JSON.stringify(publicConfig(input))])
        .stream()
        .pipeThrough(new CompressionStream("gzip")),
    ).arrayBuffer(),
  );
  if (bytes.length > 12500) throw Error("length");
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}
export async function decodePage(hash) {
  if (!/^[\w-]{1,17000}$/.test(hash)) throw Error("invalid");
  const reader = new Blob([
    Uint8Array.from(atob(hash.replaceAll("-", "+").replaceAll("_", "/")), (c) =>
      c.charCodeAt(),
    ),
  ])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"))
    .getReader();
  let size = 0,
    parts = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 200000) {
      await reader.cancel();
      throw Error("length");
    }
    parts.push(value);
  }
  return publicConfig(JSON.parse(await new Blob(parts).text()));
}
export function variantReport(v, db, events, start, end) {
  return v.variants.map((a) => {
    const ev = events.filter(
      (e) => e.variant === a.id && e.date >= start && e.date <= end,
    );
    const relevant = db.records.filter(
      (r) =>
        r.link &&
        r.link === a.link &&
        r.date >= start &&
        r.date <= end &&
        r.project === v.project,
    );
    const s = stats(relevant),
      visits = ev.reduce((n, e) => n + Number(e.visits), 0),
      outs = ev.reduce((n, e) => n + Number(e.outs), 0);
    const url = db.links.find((l) => l.id === a.link);
    const matched =
      !!url &&
      a.blocks.some(
        (b) => b.type === "button" && safeURL(b.url) === safeURL(track(url)),
      ) &&
      v.variants.filter((x) => x.link === a.link).length === 1;
    return {
      id: a.id,
      visits,
      outs,
      ctr: visits ? (100 * outs) / visits : null,
      range: interval(outs, visits),
      ...(matched
        ? {
            sales: s.sales,
            net: s.net,
            revenue: s.revenue,
            clicks: s.clicks,
            pending: s.pending,
            rpv: visits ? s.net / visits : null,
          }
        : {}),
      matched,
    };
  });
}
export function winner(rows) {
  if (rows.length < 2 || rows.some((x) => x.visits < 100 || !x.range))
    return null;
  const [best, ...rest] = [...rows].sort((a, b) => b.ctr - a.ctr);
  return rest.every((x) => x.range[1] < best.range[0]) ? best.id : null;
}
export function evaluateRule(rule, db, today = day()) {
  const since = day(1 - rule.days, today + "T12:00");
  const rows = db.records.filter(
    (x) =>
      x.project === rule.project &&
      x.date >= since &&
      x.date <= today &&
      (!rule.product || x.product === rule.product),
  );
  const s = stats(rows),
    n = Number(rule.threshold),
    exp = db.links.filter(
      (x) =>
        x.project === rule.project &&
        (!rule.product || x.product === rule.product) &&
        x.expiry &&
        x.expiry <= day(n, today + "T12:00"),
    );
  const hit =
    rule.when === "expiry"
      ? exp.length > 0
      : !!rows.length &&
        {
          nosale: s.clicks >= n && !s.sales && !s.pending,
          profit: s.net >= n,
          loss: s.net <= -n && s.pending + s.net < 0,
          low: s.clicks >= rule.min && s.cvr != null && s.cvr < n,
        }[rule.when];
  return {
    hit: !!hit,
    s,
    reason:
      rule.when === "expiry"
        ? exp.map((x) => x.name).join(" · ")
        : [
            since,
            today,
            s.clicks + " clicks",
            s.sales + " sales",
            "$" + s.net,
          ].join(" · "),
  };
}
export function runRules(db, rules, today = day()) {
  const next = { ...db, tasks: [...db.tasks], content: [...db.content] },
    created = [];
  for (const rule of rules) {
    if (
      !rule.enabled ||
      !rule.title?.trim() ||
      !db.projects.some((x) => x.id === rule.project) ||
      (rule.product &&
        !db.products.some(
          (x) => x.id === rule.product && x.project === rule.project,
        ))
    )
      continue;
    const out = evaluateRule(rule, db, today),
      target = rule.action === "draft" ? "content" : "tasks";
    if (
      !out.hit ||
      next[target].some(
        (x) =>
          x.workflow === rule.id &&
          (x.executed === today ||
            (target === "tasks" ? !x.done : x.stage === "idea")),
      )
    )
      continue;
    const item = {
      id: uid(),
      name: rule.title,
      notes: out.reason,
      product: rule.product,
      project: rule.project,
      workflow: rule.id,
      executed: today,
      date: today,
      ...(target === "tasks"
        ? {
            priority: rule.action === "alert" ? "high" : "normal",
            done: false,
            minutes: 20,
          }
        : { channel: rule.channel, stage: "idea", angle: rule.title }),
    };
    next[target].unshift(item);
    created.push(item);
  }
  return { next, created };
}
export function autoRules(db) {
  const rules = db.assets.filter(
    (a) => a.builder === "rules" && a.enabled && a.automatic,
  );
  return runRules(db, rules);
}
