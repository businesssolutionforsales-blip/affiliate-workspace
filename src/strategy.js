import { stats, day, uid, group, track } from "./model.js";
import { buildRun, saveRun } from "./flows.js";
import { interval } from "./engine.js";

export function evaluateOffer(p, rows) {
  const s = stats(rows),
    rate = Number(p.cvr) || 0,
    fee = Number(p.fee) || 0,
    refund = (Number(p.refund) || 0) / 100,
    cpc = Number(p.cpc) || 0;
  const payout = fee * (1 - refund),
    limit = (payout * rate) / 100;
  const range =
    s.clicks && s.sales <= s.clicks ? interval(s.sales, s.clicks) : null;
  const enough = s.clicks >= 100 && s.sales >= 5 && !!range;
  const fields = ["audience", "problem", "benefit", "url", "evidence"];
  const filled = fields.filter((k) => p[k]?.trim()).length;
  const parts = [
    filled * 6,
    Math.min(20, (+p.demand || 0) * 4),
    p.competition ? (6 - p.competition) * 3 : 0,
    limit
      ? cpc
        ? Math.round(25 * Math.max(0, Math.min(1, (limit - cpc) / limit)))
        : 12
      : 0,
    Math.round(10 * Math.min(1, (+p.cookie || 0) / 30)),
  ];
  const score = parts.reduce((a, b) => a + b, 0);
  const decision =
    !fee || !rate || !p.benefit?.trim()
      ? "missing"
      : !payout || (cpc && limit <= cpc) || (s.net < 0 && s.net + s.pending < 0)
        ? "risk"
        : enough && s.net > 0 && filled >= 4
          ? "grow"
          : "test";
  return {
    s,
    range,
    parts,
    score,
    decision,
    filled,
    enough,
    limit,
    payout,
    breakRate: payout ? (100 * cpc) / payout : null,
    scenarios: [0.5, 1, 1.5].map((n) => ({
      rate: Math.min(100, n * rate),
      net: 1000 * ((Math.min(100, n * rate) * payout) / 100 - cpc),
    })),
  };
}

export function template(
  kind,
  p,
  ar,
  visits = 1000,
  cost = 0,
  channel = "Social",
) {
  const t = (a, b) => (ar ? a : b);
  const nodes = [],
    edges = [];
  const add = (type, name, col, row = 0) => {
    const id = uid();
    nodes.push({
      type,
      name,
      id,
      x: 40 + col * 254,
      y: 70 + row * 177,
      actual: "",
    });
    return id;
  };
  const join = (from, to, rate) => edges.push({ id: uid(), from, to, rate });
  let last = add("source", channel, 0),
    col = 0;
  const step = (type, name, rate) => {
    const id = add(type, name, ++col);
    join(last, id, rate);
    last = id;
  };
  if (kind === "quiz") {
    step("quiz", t("بدء الاختبار", "Start quiz"), 60);
    step("page", t("نتيجة الاختبار", "Quiz result"), 70);
  }
  if (kind === "bridge") step("page", t("صفحة تمهيدية", "Bridge page"), 100);
  if (kind === "split") {
    const a = add("page", t("مراجعة", "Review"), 1),
      b = add("page", t("مقارنة", "Comparison"), 1, 1);
    join(last, a, 50);
    join(last, b, 50);
    last = add("offer", p.name, 2);
    join(a, last, 45);
    join(b, last, 30);
    col = 2;
  } else step("offer", p.name, kind === "direct" ? 100 : 45);
  step("sale", t("مبيعات", "Sales"), Number(p.cvr) || 0);
  return {
    name: p.name + " · " + channel,
    visits,
    cost,
    fee: Number(p.fee) || 0,
    nodes,
    edges,
    kind,
  };
}

export function calculate(g) {
  const nodes = new Map(g.nodes.map((n) => [n.id, n])),
    root = g.nodes.filter((n) => n.type === "source");
  if (root.length !== 1 || nodes.size !== g.nodes.length)
    return { error: "source" };
  const incoming = new Map(),
    out = new Map(),
    ids = new Set();
  for (const n of g.nodes) {
    incoming.set(n.id, 0);
    out.set(n.id, []);
  }
  for (const e of g.edges) {
    if (
      !nodes.has(e.from) ||
      !nodes.has(e.to) ||
      e.to === root[0].id ||
      nodes.get(e.from).type === "sale" ||
      ids.has(e.from + "|" + e.to) ||
      !Number.isFinite(e.rate) ||
      e.rate < 0 ||
      e.rate > 100
    )
      return { error: "edge" };
    ids.add(e.from + "|" + e.to);
    incoming.set(e.to, incoming.get(e.to) + 1);
    out.get(e.from).push(e);
  }
  const queue = g.nodes.filter((n) => !incoming.get(n.id)),
    counts = new Map([[root[0].id, +g.visits]]),
    losses = [];
  let count = 0,
    sales = 0,
    unlinked = 0;
  for (const n of queue) {
    count++;
    const edges = out.get(n.id),
      rate = edges.reduce((a, b) => a + b.rate, 0),
      visitors = counts.get(n.id) || 0;
    if (n.type !== "source" && !counts.has(n.id)) unlinked++;
    if (rate > 100.000001) return { error: "rate", name: n.name };
    if (n.type === "sale") sales += visitors;
    else if (visitors > 0)
      losses.push({
        id: n.id,
        name: n.name,
        loss: visitors * (1 - rate / 100),
        rate,
      });
    for (const e of edges) {
      if (counts.has(n.id))
        counts.set(e.to, (counts.get(e.to) || 0) + (visitors * e.rate) / 100);
      incoming.set(e.to, incoming.get(e.to) - 1);
      if (!incoming.get(e.to)) queue.push(nodes.get(e.to));
    }
  }
  if (count !== nodes.size) return { error: "cycle" };
  const revenue = sales * g.fee;
  return {
    counts,
    sales,
    revenue,
    net: revenue - g.cost,
    unlinked,
    leak: losses.sort((a, b) => b.loss - a.loss)[0],
    complete: g.nodes.some((n) => n.type === "sale" && counts.has(n.id)),
  };
}
export function buildPackage(db, v, posts, ar) {
  const t = (a, b) => (ar ? a : b),
    run = buildRun(v, posts, ar),
    plan = run.plans[0];
  const graph = template(v.kind, v, ar, v.visits, v.budget, v.channel);
  graph.fee = v.fee * (1 - v.refund / 100);
  const est = calculate(graph);
  plan.budget = v.budget;
  plan.market = v.market;
  plan.goal = v.goal;
  plan.notes = [
    plan.notes,
    v.market,
    v.strategy,
    t("هدف الصافي", "Net goal") + " $" + v.goal,
    t("صافي تقديري", "Estimated net") + " $" + est.net.toFixed(2),
  ].join("\n");
  const common = { project: v.project, product: v.id, run: plan.id };
  const page = {
    ar,
    theme: "red",
    kind: "product",
    brand: db.projects.find((x) => x.id === v.project).name,
    headline: posts[0].hook,
    intro: posts[0].body.slice(0, 300),
    cta: t("شوف تفاصيل العرض", "View offer"),
    offers: [
      {
        id: v.id,
        name: v.name,
        benefit: v.benefit,
        fit: v.audience,
        url: track(run.links[0]),
      },
      { id: "", name: "", benefit: "", fit: "", url: "" },
    ],
    questions: [
      {
        q: t("الأولوية", "Priority"),
        a: t("سهولة", "Simplicity"),
        b: t("تخصيص", "Flexibility"),
      },
      {
        q: t("الاستخدام", "Use"),
        a: t("أحيانًا", "Occasional"),
        b: t("يومي", "Daily"),
      },
      {
        q: t("معيار الشراء", "Buying factor"),
        a: t("السعر", "Price"),
        b: t("المزايا", "Features"),
      },
    ],
  };
  const asset = (builder, design) => ({
    ...common,
    id: uid(),
    builder,
    kind: "file",
    name: plan.name,
    design: JSON.stringify(design),
    tags: builder,
    notes: v.strategy,
  });
  const landing = asset("pages", page);
  const firstPage = graph.nodes.find((n) => n.type === "page");
  if (firstPage && v.kind === "bridge") firstPage.page = landing.id;
  const canvas = asset("canvas", graph);
  const landings =
    v.kind === "bridge"
      ? posts.map((post, i) =>
          i === 0
            ? landing
            : asset("pages", {
                ...page,
                headline: post.hook,
                intro: post.body.slice(0, 300),
                offers: [
                  { ...page.offers[0], url: track(run.links[i]) },
                  page.offers[1],
                ],
              }),
        )
      : [];
  landings.forEach((l, i) => {
    l.name += " · " + (i + 1);
    run.content[i].landingId = l.id;
  });
  run.assets = [canvas, ...landings];
  run.tasks.unshift({
    ...common,
    id: uid(),
    name:
      t("اختبر الروابط وراجع الإفصاح", "Check tracking links and disclosure") +
      " · " +
      v.name,
    notes: v.strategy,
    minutes: 15,
    date: day(),
    priority: "high",
    done: false,
  });
  const result = saveRun(db, run);
  return { result, run, canvas, landing, landings, est };
}
export function attribute(db, records) {
  const links = new Map(db.links.map((l) => [l.id, l])),
    posts = new Map(db.content.map((c) => [c.id, c]));
  const rows = records.map((r) => {
    const link = links.get(r.link),
      post = posts.get(r.content || link?.content);
    const conflict =
      (link &&
        ((r.content && link.content && r.content !== link.content) ||
          (r.product && link.product && r.product !== link.product) ||
          link.project !== r.project)) ||
      (post &&
        (post.project !== r.project ||
          [r.product, link?.product].some(
            (x) => x && post.product && x !== post.product,
          )));
    const valid = post && !conflict;
    return {
      ...r,
      content: valid ? post.id : "",
      method: conflict
        ? "conflict"
        : valid
          ? link?.content
            ? "link"
            : "manual"
          : "missing",
      angle: valid ? post.angle : "",
      campaign: valid ? post.run : "",
      channel: valid ? post.channel : r.channel,
      product:
        r.product || (!conflict && (post?.product || link?.product)) || "",
    };
  });
  const assigned = rows.filter((r) => r.content),
    rest = rows.filter((r) => !r.content);
  const total = stats(rows),
    matched = stats(assigned),
    unknown = stats(rest);
  return {
    rows,
    assigned,
    rest,
    total,
    matched,
    unknown,
    coverage: total.revenue ? (matched.revenue / total.revenue) * 100 : null,
  };
}
export function decisions(db, records, previous, t) {
  const now = attribute(db, records),
    before = attribute(db, previous),
    s = now.total,
    b = before.total,
    items = [];
  const products = group(now.rows, "product")
    .filter((x) => x.id)
    .sort((a, b) => b.net - a.net);
  const best = products.find((p) => p.net > 0),
    worst = products.at(-1);
  const add = (key, title, body, page, id, minutes, priority = "normal") =>
    items.push({ key, title, body, page, id, minutes, priority });
  const name = (p) => db.products.find((x) => x.id === p.id)?.name || "—";
  if (now.rest.length)
    add(
      "gaps",
      t("راجع السجلات غير المنسوبة", "Resolve unmatched entries"),
      now.rest.length +
        t(" سجل · عمولات $", " entries · commissions $") +
        now.unknown.revenue,
      "revenue",
      "",
      15,
      "high",
    );
  if (worst?.net < 0)
    add(
      "loss",
      t("راجع الخسارة قبل زيادة الإنفاق", "Check losses before spending more") +
        " · " +
        name(worst),
      t("صافي $", "Net $") +
        worst.net +
        t(" · معلّق $", " · pending $") +
        worst.pending,
      "intel",
      worst.id,
      20,
      "high",
    );
  for (const p of products
    .filter((x) => x.clicks >= 100 && !x.sales && !x.pending)
    .slice(0, 2))
    add(
      "leak" + p.id,
      t("اختبر الانتقال للعرض", "Test the path to purchase") + " · " + name(p),
      p.clicks +
        t(
          " نقرة بلا مبيعات مؤكدة. راجع الرابط ثم جرّب صفحة مختلفة.",
          " clicks without sales. Check the URL and test a new page.",
        ),
      "canvas",
      p.id,
      25,
      "high",
    );
  if (best)
    add(
      "winner",
      t("اختبر زاوية جديدة", "Test a new angle") + " · " + name(best),
      t("صافي $", "Net $") +
        best.net +
        " · " +
        best.sales +
        t(
          " مبيعات. ثبّت الجمهور وغيّر الهوك فقط.",
          " orders. Change only the hook.",
        ),
      "pilot",
      best.id,
      35,
    );
  const creative = group(now.assigned, "content").sort(
    (a, b) => b.net - a.net,
  )[0];
  if (creative?.net > 0) {
    const c = db.content.find((r) => r.id === creative.id);
    add(
      "repeat",
      t("حوّل أفضل منشور لكاروسيل", "Reuse the top post") + " · " + c.name,
      c.channel + " · $" + creative.net,
      "slides",
      c.product,
      30,
    );
  }
  const exp = db.links.filter((l) => l.expiry && l.expiry <= day(3));
  if (exp.length)
    add(
      "expiry",
      t("راجع صلاحية الروابط", "Check expiring links"),
      exp
        .map((x) => x.name)
        .slice(0, 3)
        .join(" · "),
      "links",
      "",
      10,
      "high",
    );
  if (!items.length || !s.clicks)
    add(
      "baseline",
      t("سجّل خط الأساس", "Establish a baseline"),
      t(
        "أضف زيارات ونقرات وتكاليف يوم واحد للمنشورات.",
        "Log one day of impressions, clicks and costs.",
      ),
      "report",
      "",
      15,
    );
  return {
    now,
    before,
    products,
    items: items.sort(
      (a, b) => (b.priority === "high") - (a.priority === "high"),
    ),
    delta: s.net - b.net,
    volume: (s.clicks - b.clicks) * (b.epc || 0),
    cost: b.cost - s.cost,
  };
}
