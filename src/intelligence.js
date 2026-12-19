import Papa from "papaparse";
import { stats, day, uid } from "./model.js";
import { classify } from "./engine.js";
const bounded = (n) => Math.max(0, Math.min(1, n));
const known = (x) => x !== "" && x != null && Number.isFinite(+x);
export function rank(p, rows, mode = "organic") {
  const s = stats(rows.filter((x) => x.product === p.id));
  const actual = s.clicks >= 100 && s.sales <= s.clicks;
  const est =
    p.fee > 0 && p.cvr > 0
      ? ((p.fee * p.cvr) / 100) * (1 - (+p.refund || 0) / 100)
      : null;
  const epc = actual ? s.epc : est;
  const cpc =
    p.cpc > 0 ? +p.cpc : s.clicks && s.cost ? s.cost / s.clicks : null;
  const margin =
    mode === "paid" ? (epc != null && cpc != null ? epc - cpc : null) : epc;
  const weights =
    mode === "paid" ? [15, 10, 10, 35, 10, 20] : [20, 15, 15, 20, 15, 15];
  const metrics = [
    known(p.volume)
      ? Math.log10(1 + Math.max(0, p.volume)) / 5
      : p.demand > 0
        ? p.demand / 5
        : null,
    known(p.growth) ? (50 + +p.growth) / 100 : null,
    p.competition > 0 ? (6 - p.competition) / 5 : null,
    margin == null ? null : margin > 0 ? margin / (margin + 0.5) : 0,
    [p.benefit, p.evidence, p.audience, p.kit === "yes"].filter(Boolean)
      .length / 4,
    known(p.cookie) ? p.cookie / 30 : null,
  ];
  const parts = metrics.map((x, i) =>
    x == null ? null : Math.round(bounded(x) * weights[i]),
  );
  const coverage = weights.reduce(
    (a, b, i) => a + (parts[i] == null ? 0 : b),
    0,
  );
  return {
    p,
    s,
    actual,
    epc,
    margin,
    cpc,
    weights,
    coverage,
    parts,
    score: parts.reduce((a, b) => a + (b || 0), 0),
    channel: classify(p.name + " " + (p.notes || ""))[4],
  };
}
export function readSeries(text) {
  const lines = Papa.parse(text.replace(/^\uFEFF/, ""), {
    skipEmptyLines: "greedy",
    delimitersToGuess: [",", ";", "\t"],
  }).data;
  const start = lines.findIndex((row) =>
    /^\d{4}-\d\d-\d\d$/.test(row[0]?.trim()),
  );
  if (start < 1 || lines.length > 5000) throw Error("format");
  const names = lines[start - 1]
    .slice(1, 11)
    .map((s) => s.trim().slice(0, 120));
  if (!names.length || names.some((x) => !x)) throw Error("header");
  return names.map((name, i) => {
    const points = new Map();
    for (const row of lines.slice(start)) {
      const date = row[0].trim(),
        raw = row[i + 1]?.trim();
      if (
        !/^\d{4}-\d\d-\d\d$/.test(date) ||
        !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date ||
        points.has(date) ||
        (!/^\d+(\.\d+)?$/.test(raw) && raw !== "<1") ||
        +raw > 100
      )
        throw Error("invalid");
      points.set(date, raw === "<1" ? 0.5 : +raw);
    }
    if (points.size < 4) throw Error("short");
    return {
      name,
      points: [...points.entries()].sort(([a], [b]) => a.localeCompare(b)),
    };
  });
}
export function trendStats(points, days) {
  const last = points.at(-1)[0],
    from = day(1 - days, last + "T12:00");
  const within = points.filter(([date]) => date >= from);
  const n = Math.floor(within.length / 2);
  const mean = (x) => x.reduce((a, b) => a + b[1], 0) / x.length;
  const early = n ? mean(within.slice(0, n)) : null,
    recent = n ? mean(within.slice(-n)) : null;
  return {
    within,
    n,
    early,
    recent,
    peak: within.reduce((a, b) => (b[1] > a[1] ? b : a)),
    growth: early > 0 ? ((recent - early) / early) * 100 : null,
  };
}
export function analyzeCopy(data) {
  const lines = [
    ...(data.headlines || []),
    ...(data.actions || []),
    data.notes || "",
    ...(data.excerpt || "").split(/\n+|(?<=[.!?؟])\s+/),
  ].filter(Boolean);
  const groups = [
    [
      "proof",
      /review|rated|testimonial|verified|case study|تجربتي|تقييم|آراء|دراسة حالة/i,
    ],
    [
      "urgency",
      /ends today|limited|last chance|countdown|لفترة|ينتهي|الحق|آخر فرصة|آخر فرصه/i,
    ],
    ["risk", /refund|guarantee|returns|money.back|استرجاع|استرداد|ضمان/i],
    ["trial", /free trial|demo|try free|تجربة مجانية|عرض توضيحي/i],
    ["comparison", /versus|\bvs\b|compare|alternative|مقارن|بديل|الفرق بين/i],
    ["price", /price|discount|save \d|[$€£]|خصم|السعر|جنيه|ريال/i],
    ["disclosure", /affiliate|earn a commission|إفصاح|عمولة|رابط تسويق/i],
  ];
  return groups.map(([key, regex]) => {
    const line = lines.find((s) => regex.test(s));
    if (!line) return { key, quote: "" };
    const index = line.search(regex);
    return { key, quote: line.slice(Math.max(0, index - 42), index + 86) };
  });
}
export function delta(before, now) {
  const changes = [];
  if (!now) return changes;
  if (now.status >= 400 || !now.status) changes.push("status");
  if (before) {
    for (const k of [
      "price",
      "name",
      "finalHost",
      "rate",
      "cookie",
      "fee",
      "excerpt",
    ]) {
      if (
        before[k] != null &&
        before[k] !== "" &&
        now[k] != null &&
        now[k] !== "" &&
        String(before[k]) !== String(now[k])
      )
        changes.push(k);
    }
    if (before.currency && now.currency && before.currency !== now.currency)
      changes.push("currency");
    if (
      (!before.status || before.status >= 400) &&
      now.status >= 200 &&
      now.status < 300
    )
      changes.push("recovered");
  }
  return changes;
}
export function watchResult(db, checks) {
  const products = db.products.map((p) => {
    const next = checks.get(p.id);
    if (!next) return p;
    let past = [];
    try {
      past = JSON.parse(p.watchHistory || "[]");
    } catch {}
    const before = past[0]?.url === next.url ? past[0] : null;
    const changes = delta(before, next);
    const record = { ...next, changes };
    if (before)
      for (const k of [
        "price",
        "currency",
        "name",
        "finalHost",
        "rate",
        "cookie",
        "excerpt",
      ])
        if (record[k] == null || record[k] === "") record[k] = before[k];
    const history = [
      record,
      ...past.map((x) => ({ ...x, excerpt: undefined })),
    ].slice(0, 15);
    return {
      ...p,
      watch: true,
      watchHistory: JSON.stringify(history),
      watchAlert: [
        ...new Set([
          ...(p.watchAlert || "").split(",").filter(Boolean),
          ...changes,
        ]),
      ].join(","),
    };
  });
  return { ...db, products };
}
export function taskFor(db, p, name, notes) {
  if (
    db.tasks.some((x) => x.project === p.project && !x.done && x.name === name)
  )
    return null;
  return {
    ...db,
    tasks: [
      {
        id: uid(),
        product: p.id,
        project: p.project,
        name,
        notes,
        priority: "high",
        done: false,
        date: day(),
        minutes: 20,
      },
      ...db.tasks,
    ],
  };
}
