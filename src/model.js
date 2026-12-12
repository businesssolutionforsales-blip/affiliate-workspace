export const uid = () => crypto.randomUUID();
export const iso = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export function day(n = 0, start = new Date()) {
  let d = new Date(start);
  d.setDate(d.getDate() + n);
  return iso(d);
}
export const channels = [
  "Instagram",
  "Pinterest",
  "YouTube",
  "Facebook",
  "TikTok",
  "Google",
  "Email",
  "Website",
  "Other",
];
export const tables = [
  "projects",
  "products",
  "accounts",
  "content",
  "tasks",
  "links",
  "records",
  "assets",
  "plans",
];
export const empty = () => Object.fromEntries(tables.map((t) => [t, []]));
export const validURL = (u) => {
  try {
    return ["https:", "http:"].includes(new URL(u).protocol);
  } catch {
    return false;
  }
};
export function track(l) {
  if (!validURL(l.url)) return "";
  if (!l.source && !l.medium && !l.campaign && !l.sub) return l.url;
  const u = new URL(l.url);
  for (const k of ["source", "medium", "campaign"])
    if (l[k]) u.searchParams.set("utm_" + k, l[k]);
  if (l.sub && /^[\w-]+$/.test(l.param)) u.searchParams.set(l.param, l.sub);
  return u.href;
}
export const ratio = (a, b) => (b ? a / b : null);
export function stats(rows) {
  let s = {
    views: 0,
    clicks: 0,
    sales: 0,
    cost: 0,
    revenue: 0,
    pending: 0,
    paid: 0,
    rejected: 0,
    hours: 0,
  };
  for (let r of rows) {
    for (let k of ["views", "clicks", "cost", "hours"]) s[k] += +r[k] || 0;
    if (["paid", "approved"].includes(r.status)) {
      s.sales += +r.sales || 0;
      s.revenue += +r.amount || 0;
    }
    if (["pending", "paid", "rejected"].includes(r.status))
      s[r.status] += +r.amount || 0;
  }
  for (let k of ["cost", "revenue", "paid", "pending", "rejected"])
    s[k] = Math.round(s[k] * 100) / 100;
  s.net = Math.round((s.revenue - s.cost) * 100) / 100;
  return {
    ...s,
    ctr: ratio(s.clicks * 100, s.views),
    cvr: ratio(s.sales * 100, s.clicks),
    epc: ratio(s.revenue, s.clicks),
    roi: ratio(s.net * 100, s.cost),
    rpm: ratio(s.revenue * 1000, s.views),
    hourly: ratio(s.net, s.hours),
  };
}
export function forecast({ views, ctr, cvr, fee, cpc, fixed, bridge = 100 }) {
  const visits = (views * ctr) / 100,
    clicks = (visits * bridge) / 100,
    sales = (clicks * cvr) / 100,
    cost = visits * cpc + Number(fixed),
    revenue = sales * fee;
  return {
    views,
    visits,
    clicks,
    sales,
    cost,
    revenue,
    net: revenue - cost,
    roi: ratio((revenue - cost) * 100, cost),
    limit: ratio(revenue - fixed, visits),
  };
}
export function reverse({ goal, fee, cvr, ctr, days, fixed }) {
  if (Math.min(fee, cvr, ctr, days) <= 0) return null;
  const sales = Math.ceil((+goal + +fixed) / fee),
    clicks = Math.ceil((sales * 100) / cvr),
    views = Math.ceil((clicks * 100) / ctr);
  return { sales, clicks, views, daily: Math.ceil(views / days) };
}
export function demo() {
  const d = empty(),
    names = [
      "Home Essentials",
      "Creator Tools",
      "Smart Living",
      "Digital Skills",
    ];
  const offers = [
    "Kitchen Organizers",
    "Creator Pro",
    "Robot Vacuum",
    "Design Masterclass",
  ];
  const briefs = [
    "Before & after",
    "3 editing shortcuts",
    "Pet hair test",
    "First design in 5 min",
  ];
  names.forEach((name, i) => {
    const project = "p" + i,
      product = "o" + i,
      channel = channels[[1, 0, 2, 3][i]],
      account = "a" + i,
      content = "c" + i;
    d.projects.push({
      id: project,
      name,
      channel,
      goal: [4000, 3500, 2500, 2000][i],
      status: "active",
      market: "US",
    });
    d.products.push({
      id: product,
      project,
      name: offers[i],
      network: ["Amazon", "Impact", "Amazon", "ClickBank"][i],
      price: [69, 49, 499, 129][i],
      fee: [6, 18, 23, 39][i],
      cookie: [1, 30, 1, 60][i],
      cvr: [4, 2, 3, 1][i],
      demand: 4,
      competition: 3,
      status: "active",
    });
    d.accounts.push({
      id: account,
      project,
      channel,
      name: "@" + name.toLowerCase().replace(" ", ""),
    });
    d.content.push({
      id: content,
      project,
      product,
      account,
      channel,
      name: briefs[i],
      stage: "published",
      date: day(-29),
      angle: ["Demo", "Tips", "Review", "Tutorial"][i],
    });
    d.content.push({
      id: "n" + i,
      project,
      product,
      account,
      channel,
      name: offers[i] + " • Part 2",
      stage: ["idea", "script", "editing", "scheduled"][i],
      date: day(i + 1),
    });
    d.tasks.push({
      id: "t" + i,
      project,
      name: [
        "مراجعة أداء أفضل 5 منشورات",
        "تجهيز سكريبت المقارنة",
        "اختبار رابط صفحة المنتج",
        "جدولة فيديو المراجعة",
      ][i],
      en: [
        "Review top 5 posts",
        "Draft comparison script",
        "Test the product link",
        "Schedule review video",
      ][i],
      priority: i === 1 ? "high" : "normal",
      date: day(),
      done: i === 3,
    });
    d.links.push({
      id: "l" + i,
      project,
      product,
      content,
      name: briefs[i],
      url: "https://example.com/" + product,
      source: channel.toLowerCase(),
      medium: "social",
      campaign: "launch",
    });
  });
  let seed = 42;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const trend = [
    11, 15, 13, 18, 22, 16, 14, 19, 22, 18, 21, 30, 24, 20, 22, 26, 20, 17, 22,
    28, 30, 26, 24, 26, 33, 37, 30, 27, 32, 38,
  ];
  for (let n = 0; n < 60; n++) {
    let total = trend[n % 30] * (n < 30 ? 0.74 : 1);
    d.products.forEach(({ project, id: product, fee }, i) => {
      let sales = Math.round(
          total * [0.61, 0.28, 0.17, 0.064][i] * (0.6 + rand() * 0.8),
        ),
        clicks = Math.round((sales + 1) * (16 + rand() * 25));
      d.records.unshift({
        id: "r" + i + "-" + n,
        name: offers[i],
        project,
        product,
        content: "c" + i,
        link: "l" + i,
        channel: d.projects[i].channel,
        date: day(n - 59),
        views: Math.round(clicks * (20 + rand() * 60)),
        clicks,
        sales,
        amount: sales * fee,
        cost: Math.round(total * (0.45 + rand())),
        hours: 1,
        status: n > 51 ? "approved" : "paid",
      });
    });
  }
  return d;
}
export function group(rows, key) {
  const bins = new Map();
  for (let r of rows) {
    let id = r[key] || "";
    if (!bins.has(id)) bins.set(id, []);
    bins.get(id).push(r);
  }
  return [...bins]
    .map(([id, items]) => ({ id, ...stats(items) }))
    .sort((a, b) => b.revenue - a.revenue);
}
export function validate(d) {
  if (!d || !tables.every((t) => Array.isArray(d[t]))) return false;
  const ids = new Set();
  for (const t of tables)
    for (const r of d[t]) {
      if (
        !r ||
        typeof r.id !== "string" ||
        !r.id ||
        ids.has(r.id) ||
        !r.name ||
        typeof r.name !== "string" ||
        Object.values(r).some(
          (v) =>
            v != null && !["number", "string", "boolean"].includes(typeof v),
        )
      )
        return false;
      ids.add(r.id);
      if (t !== "projects" && !d.projects.some((p) => p.id === r.project))
        return false;
      if (r.url && !validURL(r.url)) return false;
      if (
        t === "records" &&
        (!/^\d{4}-\d\d-\d\d$/.test(r.date) ||
          !["paid", "approved", "pending", "rejected"].includes(r.status) ||
          ["amount", "cost", "sales", "clicks", "views", "hours"].some(
            (k) => !Number.isFinite(+r[k]) || +r[k] < 0,
          ))
      )
        return false;
      for (const [k, s] of Object.entries({
        product: "products",
        account: "accounts",
        content: "content",
        link: "links",
      }))
        if (r[k] && !d[s].some((x) => x.id === r[k] && x.project === r.project))
          return false;
    }
  return true;
}
