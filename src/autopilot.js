import { day, stats, uid } from "./model.js";
import { attribute } from "./strategy.js";
import { watchResult } from "./intelligence.js";

export const defaults = {
  hours: 24,
  days: 14,
  min: 100,
  drop: 25,
  expiry: 7,
  selected: [],
  tasks: false,
  desktop: false,
  enabled: false,
};
export const due = (plan, now) =>
  !!plan.enabled && (!plan.next || plan.next <= now);
export const eligible = (db, plan) =>
  db.products.filter(
    (p) =>
      p.watch &&
      /^https:\/\//i.test(p.url) &&
      plan.selected.some(
        (x) => x.id === p.id && x.url === p.url && x.project === p.project,
      ),
  );
export function performance(db, plan, today = day()) {
  const start = day(1 - plan.days, today + "T12:00"),
    prev = day(-plan.days, start + "T12:00");
  const rows = attribute(
    db,
    db.records.filter((x) => x.date >= prev && x.date <= today),
  ).rows;
  const bins = new Map();
  let skipped = 0;
  for (const r of rows) {
    if (r.method === "conflict" || !r.product) {
      skipped++;
      continue;
    }
    const label =
      db.plans.find((x) => x.id === r.campaign)?.name || r.channel || "";
    const id = JSON.stringify([
      r.project,
      r.product,
      r.campaign || "",
      r.channel || "",
    ]);
    if (!bins.has(id))
      bins.set(id, {
        id,
        project: r.project,
        product: r.product,
        label,
        channel: r.channel,
        now: [],
        before: [],
      });
    bins.get(id)[r.date >= start ? "now" : "before"].push(r);
  }
  const list = [];
  for (const b of bins.values()) {
    const a = stats(b.now),
      old = stats(b.before);
    const enough = a.clicks >= plan.min && a.sales <= a.clicks;
    const change =
      a.clicks > 0 &&
      old.clicks >= plan.min &&
      old.epc > 0 &&
      old.sales <= old.clicks
        ? 100 * (a.epc / old.epc - 1)
        : null;
    const kind = !enough
      ? "sample"
      : a.net + a.pending < 0
        ? "loss"
        : a.pending > 0
          ? "pending"
          : change != null && change <= -plan.drop
            ? "drop"
            : !a.sales
              ? "zero"
              : a.sales >= 5 &&
                  a.net > 0 &&
                  old.net > 0 &&
                  old.clicks >= plan.min &&
                  old.sales <= old.clicks
                ? "grow"
                : "hold";
    list.push({
      id: b.id,
      project: b.project,
      product: b.product,
      label: b.label,
      channel: b.channel,
      a,
      old,
      change,
      kind,
    });
  }
  return { list, skipped, start, prev, today };
}
export function evaluate(db, plan, checks, today = day()) {
  const next = watchResult(db, checks),
    events = [],
    active = [];
  const add = (kind, p, detail, key, extra = {}) => {
    const fingerprint = JSON.stringify([p.id, kind, key]);
    active.push(fingerprint);
    if (!plan.active?.includes(fingerprint))
      events.push({
        kind,
        name: p.name,
        product: p.id,
        project: p.project,
        detail,
        fingerprint,
        ...extra,
      });
  };
  for (const p of eligible(next, plan)) {
    const check = checks.get(p.id);
    if (!check) continue;
    const [now, last] = JSON.parse(p.watchHistory);
    if (!now.status || now.status >= 400)
      add("status", p, String(now.status || "—"), now.status);
    if (now.missingRegistry) add("registry", p, "OpenAffiliate", p.registry);
    for (const key of now.changes.filter((k) => k !== "status")) {
      const detail = ["excerpt", "recovered"].includes(key)
        ? ""
        : String(last?.[key] ?? "—") + " → " + now[key];
      add(key, p, detail, key === "excerpt" ? now.at : detail);
    }
  }
  const limit = day(plan.expiry, today + "T12:00");
  for (const l of db.links.filter((x) => x.expiry && x.expiry <= limit)) {
    const p = db.products.find((x) => x.id === l.product) || {
      id: "",
      name: l.name,
      project: l.project,
    };
    add(l.expiry < today ? "expired" : "expiry", p, l.name + " · " + l.expiry, [
      l.id,
      l.expiry,
    ]);
  }
  const report = performance(db, plan, today);
  for (const x of report.list) {
    const p = db.products.find((p) => p.id === x.product);
    if (p && ["loss", "drop", "zero", "grow"].includes(x.kind))
      add(
        x.kind,
        p,
        [
          x.label,
          "EPC $" + x.a.epc.toFixed(2),
          "Net $" + x.a.net.toFixed(2),
          x.a.clicks + " clicks",
          x.kind === "drop" ? Math.round(x.change) + "%" : "",
        ]
          .filter(Boolean)
          .join(" · "),
        x.id,
      );
  }
  return { next, events, active, report };
}
export function makeTasks(db, events, title, today = day(), manual = false) {
  const tasks = [...db.tasks];
  for (const e of events) {
    if (
      (!manual && ["grow", "recovered"].includes(e.kind)) ||
      tasks.some(
        (x) => x.autoKey === e.fingerprint && (!x.done || x.date === today),
      )
    )
      continue;
    if (
      !db.projects.some((p) => p.id === e.project) ||
      (e.product &&
        !db.products.some((p) => p.id === e.product && p.project === e.project))
    )
      continue;
    tasks.unshift({
      id: uid(),
      autoKey: e.fingerprint,
      project: e.project,
      product: e.product,
      name: title(e.kind) + " · " + e.name,
      notes: e.detail,
      done: false,
      date: today,
      priority: "high",
      minutes: 20,
    });
  }
  return { ...db, tasks };
}
