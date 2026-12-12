import { day, uid, track, stats } from "./model.js";
export const secure = (value) => {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !u.username && !u.password;
  } catch {
    return false;
  }
};
export function issue(v) {
  if (
    !v.name.trim() ||
    !v.audience.trim() ||
    !v.problem.trim() ||
    !v.benefit.trim()
  )
    return "fields";
  if (
    !v.start ||
    !v.time ||
    !Number.isFinite(Date.parse(v.start + "T" + v.time))
  )
    return "date";
  if (!secure(v.url)) return "url";
  const params = new URL(v.url).searchParams;
  if (
    (v.param && params.has(v.param)) ||
    (v.utm &&
      ["source", "campaign", "medium"].some((k) => params.has("utm_" + k)))
  )
    return "overwrite";
  return "";
}
export function drafts(v, ar) {
  const { name: n, benefit: b, problem: p, audience: a } = v;
  const arText = [
    [
      "المشكلة",
      "إيه أكتر خطوة بتعطّلك؟",
      "لو بتواجه مشكلة «" +
        p +
        "»، جرّب تحدد الخطوة اللي بتاخد منك أطول وقت. شوف " +
        n +
        " وركّز على «" +
        b +
        "». هل بتختصر الخطوة دي فعلًا؟",
      "شوف التفاصيل وقارنها بطريقتك.",
    ],
    [
      "المقارنة",
      "قبل ما تغيّر طريقتك، جرّب الاختبار ده.",
      "اختار مهمة واحدة وسجّل الوقت والتكلفة بطريقتك الحالية. دلوقتي راجع إزاي " +
        n +
        " بيقدّم «" +
        b +
        "» لنفس المهمة. احسب وقت التجهيز كمان عشان المقارنة تبقى عادلة.",
      "راجع طريقة الاستخدام هنا.",
    ],
    [
      "الجمهور",
      n + " مناسب لمين؟",
      "لو أنت ضمن فئة «" +
        a +
        "» فاسأل نفسك كام مرة بتواجه «" +
        p +
        "» في الأسبوع. لو ده نادر، الحل اللي عندك ممكن يكفي. لو بيتكرر، ابحث عن «" +
        b +
        "» في مواصفات المنتج.",
      "اتأكد من ملاءمته لاحتياجك.",
    ],
    [
      "التكلفة",
      "السعر لوحده مش كفاية للحكم.",
      "قبل ما تختار " +
        n +
        "، اقسم التكلفة الكاملة على عدد المرات اللي فعلًا هتستخدمه فيها. لو أهم سبب للشراء هو «" +
        b +
        "»، اتأكد إنها متاحة في الاختيار اللي بتدفع تمنه.",
      "راجع السعر والشروط الحالية.",
    ],
    [
      "الدليل",
      "إيه الدليل اللي يخليك تقرر؟",
      "دور على مثال واضح لـ «" +
        b +
        "» في " +
        n +
        ". اختار مثال قريب من ظروفك، واسأل هل النتيجة هتتغير لو الوقت أو الميزانية اختلفوا؟",
      "ابدأ بمراجعة تفاصيل المنتج.",
    ],
    [
      "قائمة مراجعة",
      "٣ أسئلة قبل ما تدفع",
      "١. هل " +
        n +
        " مناسب لاحتياجك بخصوص «" +
        p +
        "»؟\n٢. هل «" +
        b +
        "» متاحة من أول استخدام؟\n٣. إيه الشروط لو المنتج ما ناسبكش؟",
      "احتفظ بالأسئلة وراجع الإجابات هنا.",
    ],
    [
      "قرار الشراء",
      "إمتى تأجّل الشراء؟",
      "لو مش محدد هتستخدم " +
        n +
        " في إيه بكرة، استنى. اكتب أول مهمة محتاج فيها «" +
        b +
        "» وحدد النتيجة اللي تستاهل التكلفة.",
      "لو حددت المهمة، شوف المواصفات هنا.",
    ],
  ];
  const enText = [
    [
      "Problem",
      "Which step slows you down?",
      "If you struggle with " +
        p +
        ", isolate the slowest part. Look at " +
        n +
        " and check whether “" +
        b +
        "” addresses that specific step.",
      "Compare the details with your routine.",
    ],
    [
      "Comparison",
      "Try this before switching.",
      "Time one task with your usual method. Look at how " +
        n +
        " handles “" +
        b +
        "” on the same task. Include setup time for a fair comparison.",
      "Check how it works.",
    ],
    [
      "Audience",
      "Who should consider " + n + "?",
      "For " +
        a +
        ", the first question is how often " +
        p +
        " gets in the way. If it rarely happens, your current setup may be enough. If it happens often, look for “" +
        b +
        "” in the specs.",
      "Check whether it fits.",
    ],
    [
      "Cost",
      "What would you pay per use?",
      "Divide the total cost of " +
        n +
        " by the number of times you would realistically use it. If “" +
        b +
        "” drives your decision, check that your chosen option includes it.",
      "Review current pricing and terms.",
    ],
    [
      "Proof",
      "What would convince you?",
      "Look for a real example of “" +
        b +
        "” with " +
        n +
        ". Match the example to your own constraints. Would it still work with your budget and time?",
      "Explore the details.",
    ],
    [
      "Checklist",
      "Three checks before buying",
      "1. Does " +
        n +
        " help with " +
        p +
        "?\n2. Is “" +
        b +
        "” available from day one?\n3. What happens if it is a poor fit?",
      "Save this list and check the answers.",
    ],
    [
      "Decision",
      "When should you wait?",
      "If you cannot name the first task you would use " +
        n +
        " for tomorrow, hold off. Identify where “" +
        b +
        "” would matter and decide what result would justify the cost.",
      "Have a task in mind? Review the details.",
    ],
  ];
  return (ar ? arText : enText)
    .slice(0, +v.count)
    .map(([angle, hook, body, cta], i) => ({
      angle,
      hook,
      body,
      cta,
      date: day(i * Number(v.gap), v.start + "T12:00"),
      time: v.time,
    }));
}
export function promptFor(v, ar) {
  return JSON.stringify({
    task:
      "Write " +
      v.count +
      " distinct finished organic " +
      v.channel +
      " captions in " +
      (ar ? "Egyptian Arabic" : "English") +
      ". Mix specific examples, objections, comparison, and a practical checklist. Use only the product details supplied as data. No invented claims, personal experience, numbers, links or hashtags. Do not include affiliate disclosure or URLs, these will be added separately. Output ONLY a JSON array with " +
      v.count +
      " objects with these exact keys, each a nonempty string: angle, hook, body, cta. Body should be 2 to 4 short sentences.",
    product: v.name,
    audience: v.audience,
    problem: v.problem,
    feature: v.benefit,
  });
}
export function parseCreative(s, posts) {
  const arr = JSON.parse(
    s
      .trim()
      .replace(/^\x60\x60\x60(?:json)?/i, "")
      .replace(/\x60\x60\x60$/, ""),
  );
  if (!Array.isArray(arr) || arr.length !== posts.length) throw Error();
  return posts.map((p, i) => {
    const next = { ...p };
    for (let k of ["hook", "body", "angle", "cta"]) {
      const v = arr[i]?.[k];
      if (
        typeof v !== "string" ||
        !v.trim() ||
        v.length > 1800 ||
        /https?:\/\/|www\./i.test(v)
      )
        throw Error();
      next[k] = v.trim();
    }
    return next;
  });
}
export function buildRun(v, posts, ar) {
  const id = uid(),
    tag = "a" + id.replaceAll("-", "").slice(0, 10);
  const common = { project: v.project, product: v.id, run: id };
  const content = [],
    links = [],
    tasks = [];
  const plan = {
    ...common,
    id,
    name: v.name + " · " + v.channel + " · " + v.start,
    channel: v.channel,
    audience: v.audience,
    date: v.start,
    budget: 0,
    notes: [v.problem, v.benefit, tag].join("\n"),
  };
  posts.forEach((p, i) => {
    const name = p.hook.trim(),
      c = {
        ...common,
        id: uid(),
        name,
        hook: name,
        channel: v.channel,
        angle: p.angle,
        stage: "script",
        date: p.date,
        time: p.time,
        notes: [
          name,
          p.body.trim(),
          p.cta.trim(),
          ar
            ? "إفصاح عن رابط عمولة. ممكن أحصل على عمولة لو اشتريت من خلاله."
            : "Affiliate disclosure. I may earn a commission if you buy through this link.",
        ].join("\n\n"),
      };
    content.push(c);
    links.push({
      ...common,
      id: uid(),
      name,
      content: c.id,
      url: v.url,
      param: v.param,
      sub: v.param ? tag + (i + 1) : "",
      source: v.utm ? v.channel.toLowerCase() : "",
      medium: v.utm ? "social" : "",
      campaign: v.utm ? tag : "",
    });
    tasks.push({
      ...common,
      id: uid(),
      name: (ar ? "مراجعة وتجهيز · " : "Review and prepare · ") + name,
      date: p.date,
      priority: i ? "normal" : "high",
      done: false,
      minutes: 20,
      notes: v.channel + " · " + p.time + "\n" + track(links[i]),
    });
  });
  tasks.push({
    ...common,
    id: uid(),
    name: (ar ? "تحليل نتائج الحملة · " : "Review results · ") + v.name,
    date: day(2, posts.at(-1).date + "T12:00"),
    priority: "high",
    minutes: 30,
    done: false,
    notes: ar
      ? "استورد العمولات وقارن صافي الربح لكل منشور."
      : "Import commissions and compare net by post.",
  });
  return { plans: [plan], content, links, tasks };
}
export function saveRun(db, run) {
  if (
    db.plans.some((x) => x.run === run.plans[0].id) ||
    run.content.some((c) =>
      db.content.some(
        (x) =>
          x.product === c.product &&
          x.channel === c.channel &&
          x.date === c.date &&
          x.time === c.time,
      ),
    )
  )
    throw Error("overlap");
  if (run.links.some((l) => l.sub && db.links.some((x) => x.sub === l.sub)))
    throw Error("duplicate");
  const next = { ...db };
  for (const k in run) next[k] = [...run[k], ...db[k]];
  return next;
}
export function alerts(db, t, today = day()) {
  let a = [];
  for (const l of db.links)
    if (l.expiry && l.expiry <= day(3, today + "T12:00"))
      a.push({
        project: l.project,
        key: l.id + l.expiry,
        name:
          (l.expiry < today
            ? t("رابط منتهي", "Expired")
            : t("قرب انتهاء العرض", "Expiring soon")) +
          " · " +
          l.name,
        notes: l.expiry,
      });
  for (const p of db.products) {
    const rows = db.records.filter(
        (x) =>
          x.product === p.id &&
          x.date >= day(-6, today + "T12:00") &&
          x.date <= today,
      ),
      s = stats(rows);
    if (s.net < 0 && s.cost >= 10 && s.pending + s.net < 0)
      a.push({
        project: p.project,
        key: p.id + "loss",
        name: t("راجع خسارة آخر ٧ أيام", "Review 7-day loss") + " · " + p.name,
        notes: "−$" + Math.abs(s.net),
      });
    if (s.clicks >= 100 && !s.sales && !s.pending)
      a.push({
        project: p.project,
        key: p.id + "click",
        name:
          t("افحص التتبع وصفحة البيع", "Check attribution and sales page") +
          " · " +
          p.name,
        notes:
          s.clicks +
          t(" نقرة بدون مبيعات مؤكدة", " clicks without approved sales"),
      });
  }
  return a.filter(
    (x) =>
      !db.tasks.some((r) => r.rule === x.key && (!r.done || r.date === today)),
  );
}

export function reconcile(db, publisher, rows) {
  const result = { new: [], changed: [], skipped: [], same: [] },
    seen = new Set();
  for (const row of rows) {
    const id = "awin-" + publisher + "-" + row.id;
    const existing = db.records.find((x) => x.id === id);
    let status = {
      approved: row.paid ? "paid" : "approved",
      pending: "pending",
      declined: "rejected",
      deleted: "rejected",
    }[row.status];
    const matches = db.links.filter(
      (l) => l.sub === row.sub && l.param === "clickref" && l.sub,
    );
    const link = matches[0];
    const why =
      !/^\d+$/.test(row.id) ||
      !["paid", "approved", "pending", "rejected"].includes(status) ||
      !/^\d{4}-\d\d-\d\d$/.test(row.date) ||
      !/^\d+(\.\d+)?$/.test(row.amount) ||
      !Number.isFinite(+row.amount)
        ? "format"
        : row.currency !== "USD"
          ? "currency"
          : seen.has(id)
            ? "duplicate"
            : matches.length !== 1 || (existing && existing.link !== link.id)
              ? "match"
              : "";
    if (why) {
      result.skipped.push({ ...row, why });
      continue;
    }
    seen.add(id);
    const creative = db.content.find((c) => c.id === link.content);
    const item = {
      id,
      project: link.project,
      product: link.product,
      content: link.content,
      link: link.id,
      name: "Awin #" + row.id,
      channel: creative?.channel || "Other",
      cost: 0,
      clicks: 0,
      views: 0,
      hours: 0,
      ...existing,
      status,
      date: row.date,
      amount: Number(row.amount),
      sales: row.type?.toLowerCase() === "sale" ? 1 : 0,
    };
    if (existing?.status === "paid" && status === "approved")
      item.status = "paid";
    result[
      !existing
        ? "new"
        : existing.status === item.status &&
            existing.amount === item.amount &&
            existing.date === item.date &&
            existing.sales === item.sales
          ? "same"
          : "changed"
    ].push(item);
  }
  return result;
}
export function mergeRecords(db, diff) {
  const updates = new Map(diff.changed.map((r) => [r.id, r]));
  return {
    ...db,
    records: [...diff.new, ...db.records.map((r) => updates.get(r.id) || r)],
  };
}

export function reminders(rows, now = new Date()) {
  const stamp = (d) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  const escape = (v) =>
    String(v)
      .replace(/\\/g, "\\\\")
      .replace(/\r\n?|\n/g, "\\n")
      .replace(/[;,]/g, (c) => "\\" + c);
  const encoder = new TextEncoder();
  function fold(line) {
    let len = 0,
      s = "";
    for (const ch of line) {
      const size = encoder.encode(ch).length;
      if (len + size > 75) {
        s += "\r\n ";
        len = 1;
      }
      s += ch;
      len += size;
    }
    return s;
  }
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Affiliate Workspace//Campaign//EN",
    "CALSCALE:GREGORIAN",
  ];
  for (const c of rows)
    lines.push(
      "BEGIN:VEVENT",
      "UID:" + escape(c.id) + "@affiliate-workspace.vercel.app",
      "DTSTAMP:" + stamp(now),
      "DTSTART:" + stamp(c.due),
      "DURATION:PT20M",
      "SUMMARY:" + escape(c.channel + " · " + c.name),
      "DESCRIPTION:" + escape(c.text),
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "TRIGGER:-PT15M",
      "DESCRIPTION:" + escape(c.name),
      "END:VALARM",
      "END:VEVENT",
    );
  return [...lines, "END:VCALENDAR", ""].map(fold).join("\r\n");
}
