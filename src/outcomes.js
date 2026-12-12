import { stats, iso, uid, day } from "./model.js";
export const metrics = ["views", "clicks", "sales", "amount", "cost", "hours"];
export function batchDay(db, rows, date) {
  if (!date || iso(new Date(date + "T12:00")) !== date || date > day())
    throw Error("date");
  const next = new Map();
  for (const [id, input] of Object.entries(rows)) {
    const c = db.content.find((x) => x.id === id);
    if (!c) throw Error("content");
    const existing = db.records.find(
      (r) => r.dailyEntry === id && r.date === date,
    );
    const numbers = Object.fromEntries(
      metrics.map((k, i) => {
        const value = Number(input[k] ?? existing?.[k] ?? 0);
        if (
          !Number.isFinite(value) ||
          value < 0 ||
          value > 1e10 ||
          (i < 3 && !Number.isInteger(value))
        )
          throw Error("numbers");
        return [k, value];
      }),
    );
    const r = {
      id: existing?.id || uid(),
      project: c.project,
      product: c.product,
      channel: c.channel,
      content: id,
      dailyEntry: id,
      date,
      name: c.name,
      status: "approved",
      ...existing,
      ...numbers,
    };
    next.set(r.id, r);
  }
  return {
    ...db,
    records: [...next.values(), ...db.records.filter((r) => !next.has(r.id))],
  };
}
export function outcome(db, posts, start, end) {
  const days = Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1;
  const prior = day(-days, start + "T12:00");
  const ids = new Set(posts.map((p) => p.id));
  const selected = db.records.filter(
    (r) => ids.has(r.content) && r.date >= prior && r.date <= end,
  );
  const current = selected.filter((r) => r.date >= start),
    previous = selected.filter((r) => r.date < start);
  const bins = new Map();
  for (const r of current) {
    if (!bins.has(r.content)) bins.set(r.content, []);
    bins.get(r.content).push(r);
  }
  return {
    current: stats(current),
    previous: stats(previous),
    prior,
    rows: posts.map((c) => ({
      id: c.id,
      name: c.name,
      channel: c.channel,
      angle: c.angle || "",
      count: bins.get(c.id)?.length || 0,
      ...stats(bins.get(c.id) || []),
    })),
  };
}
