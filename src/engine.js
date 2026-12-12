import { stats, ratio, forecast, day } from "./model.js";
export function score(p) {
  const parts = [
    Math.min(25, Math.max(0, (+p.demand || 0) * 5)),
    p.competition ? Math.max(0, (6 - p.competition) * 4) : 0,
    Math.min(25, Math.max(0, ((+p.fee || 0) * (+p.cvr || 0)) / 4)),
    Math.min(10, Math.max(0, (+p.cookie || 0) / 3)),
    ["audience", "problem", "benefit", "url"].filter((k) => p[k]?.trim())
      .length * 5,
  ];
  return { parts, total: Math.round(parts.reduce((a, b) => a + b, 0)) };
}
export function scaling(v) {
  let visitors = +v.posts * +v.reach;
  const base = forecast({
    ...v,
    views: visitors,
    bridge: 100,
    fixed: +v.fixed + v.posts * v.unit,
  });
  const effective = +v.fee * (1 - v.refund / 100),
    net = base.sales * effective - base.cost;
  const contribution =
    ((v.reach * v.ctr) / 100) * ((effective * v.cvr) / 100 - v.cpc) - v.unit;
  return {
    ...base,
    net,
    revenue: base.sales * effective,
    roi: ratio(net * 100, base.cost),
    epc: (effective * v.cvr) / 100,
    breakeven: contribution > 0 ? Math.ceil(v.fixed / contribution) : null,
    breakSales: effective > 0 ? Math.ceil(base.cost / effective) : null,
    limit: base.clicks
      ? (base.sales * effective - v.fixed - v.unit * v.posts) / base.clicks
      : null,
  };
}
export function interval(hits, n) {
  if (n <= 0 || hits > n || hits < 0) return null;
  const p = hits / n,
    z = 1.96,
    a = 1 + (z * z) / n,
    mid = (p + (z * z) / (2 * n)) / a,
    half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / a;
  return [Math.max(0, mid - half) * 100, Math.min(1, mid + half) * 100];
}
export function compare(a, b, k = "cvr") {
  const [x, y] = k === "ctr" ? ["clicks", "views"] : ["sales", "clicks"];
  const ai = interval(a[x], a[y]),
    bi = interval(b[x], b[y]);
  if (!ai || !bi) return null;
  const d = (b[x] * 100) / b[y] - (a[x] * 100) / a[y];
  const lo =
    d - Math.hypot((100 * b[x]) / b[y] - bi[0], ai[1] - (100 * a[x]) / a[y]);
  const hi =
    d + Math.hypot(bi[1] - (100 * b[x]) / b[y], (100 * a[x]) / a[y] - ai[0]);
  return { ai, bi, lo, hi, d, winner: lo > 0 ? "B" : hi < 0 ? "A" : null };
}
export function attributed(c, rows) {
  const s = stats(rows.filter((r) => r.content === c.id));
  return {
    ...s,
    name: c.name,
    id: c.id,
    channel: c.channel,
    hook: c.hook,
    angle: c.angle,
    cpa: ratio(s.cost, s.sales),
  };
}
export function daily(tasks, minutes, date = day()) {
  let left = minutes;
  const due = tasks
    .filter((x) => !x.done && x.date <= date)
    .sort(
      (a, b) =>
        Number(b.priority === "high") - Number(a.priority === "high") ||
        a.date.localeCompare(b.date),
    );
  const chosen = due.filter((r) => {
    const n = +r.minutes || 30;
    if (n > left) return false;
    left -= n;
    return true;
  });
  return { due, chosen, left };
}
export function estimateImpact(s, p) {
  const clicks = (s.clicks - p.clicks) * (p.epc || 0);
  return {
    clicks,
    yield: s.revenue - p.revenue - clicks,
    cost: p.cost - s.cost,
  };
}
export function datedTasks(items, project, source, start = day()) {
  return items.map((x, i) => ({
    id: crypto.randomUUID(),
    name: x,
    project,
    date: day(i, start + "T12:00"),
    priority: i === 0 ? "high" : "normal",
    done: false,
    minutes: 30,
    notes: source,
  }));
}
export function classify(text) {
  const groups = [
    [
      /vacuum|clean|kitchen|organizer|منزل|تنظيف|مكنسة|مطبخ|منظم/i,
      ["أصحاب البيوت المشغولين", "Busy households"],
      ["الوقت الضائع في الأعمال اليومية", "Time spent on chores"],
      [
        "قارن وقت تنفيذ نفس المهمة بالطريقة المعتادة",
        "Time the same job using the usual method",
      ],
      "Pinterest",
    ],
    [
      /course|learn|training|masterclass|تعلم|كورس|تدريب/i,
      ["المبتدئون في المهارة", "New learners"],
      ["الحيرة بين مصادر التعلم", "Choosing a suitable learning path"],
      [
        "اعرض درسًا متاحًا وما يستطيع المتعلم تنفيذه بعده",
        "Show a sample lesson and its practical output",
      ],
      "YouTube",
    ],
    [
      /app|software|creator|tool|\bai\b|برنامج|تطبيق|أداة/i,
      ["صنّاع المحتوى والمستقلون", "Creators and freelancers"],
      ["تكرار خطوات العمل اليدوي", "Repetitive workflows"],
      [
        "سجّل مقارنة لنفس المهمة مع توضيح قيود الخطة",
        "Record the same workflow and show plan limits",
      ],
      "YouTube",
    ],
    [
      /fashion|dress|clothes|style|ملابس|أزياء/i,
      ["المتسوقون عبر الإنترنت", "Online shoppers"],
      ["اختيار الخامة والمقاس المناسبين", "Sizing and fabric uncertainty"],
      [
        "اعرض الخامة في إضاءة طبيعية ودليل المقاس",
        "Show material in daylight and the sizing guide",
      ],
      "Instagram",
    ],
  ];
  return (
    groups.find((g) => g[0].test(text)) || [
      null,
      ["المشترون الذين يقارنون البدائل", "Buyers comparing alternatives"],
      ["تحديد ملاءمة المنتج للاستخدام", "Assessing fit"],
      [
        "قارن أهم شرط للشراء مع بديل مماثل",
        "Compare the main purchase criterion against an alternative",
      ],
      "Google",
    ]
  );
}
