import { day, uid, stats, group } from "./model.js";
import { buildRun, saveRun, secure } from "./flows.js";
import { attribute } from "./strategy.js";
import { interval } from "./engine.js";
export const media = [
  ["reel", "Reels", "Instagram", 30],
  ["carousel", "Carousel", "Instagram", 20],
  ["pin", "Pinterest Pin", "Pinterest", 50],
  ["post", "Facebook", "Facebook", 30],
  ["short", "Shorts", "YouTube", 20],
  ["email", "Email", "Email", 10],
  ["hook", "Hooks", "Instagram", 100],
  ["ugc", "UGC", "TikTok", 15],
  ["article", "Article", "Website", 5],
];
export const videoTypes = ["reel", "short", "ugc"];
export function excerptList(text) {
  return text
    .replace(/https?:\/\/\S+/gi, "")
    .split(/\n+|(?<=[.!?؟。])\s+/u)
    .map((x) => x.trim())
    .filter((x) => x.length > 2)
    .flatMap((x) => x.match(/.{1,320}(?:\s|$)|.{1,320}/gu) || [])
    .slice(0, 100);
}
export function makeBatch(v) {
  const ar = v.lang === "ar",
    t = (a, b) => (ar ? a : b);
  const n = v.name.trim(),
    p = v.problem.trim(),
    benefit = v.benefit.trim(),
    a = v.audience.trim();
  if (
    !n ||
    !benefit ||
    !a ||
    !p ||
    !v.start ||
    !v.time ||
    !Number.isInteger(+v.gap) ||
    v.gap < 1
  )
    throw Error("brief");
  const input = v.remix ? excerptList(v.source) : [];
  if (v.remix && !input.length) throw Error("source");
  const angles = ar
    ? [
        [
          "تجربة عملية",
          "جرّب نفس المهمة مرتين",
          "اعملها بطريقتك العادية، وبعدها شوف إيه اللي بيتغير مع " +
            n +
            ". احسب وقت التجهيز كمان.",
        ],
        [
          "التكلفة",
          "احسب تكلفة الاستخدام",
          "اقسم السعر على عدد المرات اللي هتستخدمه فيها فعلًا. قارن الناتج بتكلفة البديل.",
        ],
        [
          "الملاءمة",
          "مين ممكن يستغنى عنه؟",
          "لو الحل اللي عندك بيعمل نفس المهمة من غير مجهود إضافي، استنى قبل ما تشتري.",
        ],
        [
          "المقارنة",
          "حط البديلين جنب بعض",
          "ثبّت ظروف التجربة، وقارن النتيجة ووقت التنفيذ وسهولة التكرار.",
        ],
        [
          "البداية",
          "أول استخدام هو الاختبار",
          "راجع خطوات التجهيز والمتطلبات. إيه اللي هتحتاجه قبل ما تبدأ؟",
        ],
        [
          "الاعتراض",
          "إيه اللي يخليك تتردد؟",
          "دوّر على مثال بيوضح الاستخدام في ظروف قريبة منك، وراجع القيود قبل اتخاذ القرار.",
        ],
        [
          "المشكلة",
          "إيه أكتر خطوة بتعطّلك؟",
          "حدد الخطوة اللي بتاخد منك أكبر مجهود، وشوف المنتج بيغيّر فيها إيه بالضبط.",
        ],
        [
          "قائمة مراجعة",
          "٣ أسئلة قبل الشراء",
          "هتستخدمه إمتى؟ هتحتاج إيه معاه؟ ولو ما ناسبكش، إيه شروط الإرجاع؟",
        ],
        [
          "الاستمرارية",
          "فكّر في الأسبوع التاني",
          "هل الإعداد سهل تكراره؟ راجع متطلبات الصيانة وأي مصاريف مستمرة.",
        ],
        [
          "الدليل",
          "شوف النتيجة من قريب",
          "اطلب عرضًا للخطوات من البداية للنهاية، وقارن النتيجة بالوصف المكتوب.",
        ],
      ]
    : [
        [
          "Demo",
          "Try the same task twice",
          "Start with your current routine. Repeat it with " +
            n +
            " and include setup time in the comparison.",
        ],
        [
          "Cost",
          "What does one use cost?",
          "Divide the total price by your realistic number of uses. Compare that figure with your current option.",
        ],
        [
          "Fit",
          "Who could skip it?",
          "If your current setup does the same job with little effort, you may already have what you need.",
        ],
        [
          "Comparison",
          "Put both options side by side",
          "Keep the conditions identical and compare results, effort and cleanup.",
        ],
        [
          "Setup",
          "The first use is the test",
          "Check the setup steps. What else would you need before you could start?",
        ],
        [
          "Objection",
          "What would hold you back?",
          "Look for a demonstration that matches your circumstances. Check limitations before deciding.",
        ],
        [
          "Problem",
          "Which step slows you down?",
          "Identify the part that takes the most effort. Check exactly how the product changes that step.",
        ],
        [
          "Checklist",
          "Three questions before buying",
          "When will you use it? What else will you need? What happens if you return it?",
        ],
        [
          "Routine",
          "Think about week two",
          "Check recurring costs and maintenance. Can you repeat the setup on a busy day?",
        ],
        [
          "Evidence",
          "Look closer at the result",
          "Watch a complete demonstration and compare the outcome with the product description.",
        ],
      ];
  const hooks = ar
    ? [
        "قبل ما تختار " + n + "،",
        "لو بتواجه «" + p + "»،",
        "دليل سريع لـ " + a + " —",
        "قبل ما تدفع في " + n + "،",
        "وأنت بتقارن البدائل،",
        "لو أولويتك «" + benefit + "»،",
        "سؤال عن " + n + " —",
        "في تجربتك الجاية،",
        "لو لسه متردد،",
        "من وجهة نظر " + a + " —",
      ]
    : [
        "Before you choose " + n + ",",
        "Dealing with " + p + "?",
        "A guide for " + a + " —",
        "Before spending on " + n + ",",
        "Comparing alternatives?",
        "If you care about " + benefit + ",",
        "A question about " + n + " —",
        "On your next trial,",
        "Still undecided?",
        "For " + a + " —",
      ];
  const calls = ar
    ? [
        "احفظ الفكرة للتجربة الجاية.",
        "قارن المواصفات مع احتياجك من الرابط.",
        "راجع السعر الحالي وشروط العرض من الرابط.",
      ]
    : [
        "Save this for your next test.",
        "Use the link to compare specs with your needs.",
        "Check the current price and offer terms at the link.",
      ];
  const output = [];
  for (const [format, , channel, max] of media) {
    const count = +v.counts[format] || 0;
    if (count < 0 || count > max || !Number.isInteger(count))
      throw Error("count");
    for (let i = 0; i < count; i++) {
      const index = (i + media.findIndex((x) => x[0] === format) * 3) % 10;
      const [angle, question, action] = angles[index];
      const lead = input.length ? input[i % input.length] : "";
      const focus =
        lead || t("المشكلة اللي بنراجعها · ", "The problem to solve · ") + p;
      const feature =
        t(
          "مع " + n + "، ركّز على النقطة دي",
          "When evaluating " + n + ", check this feature",
        ) +
        " — " +
        benefit;
      const hook =
        hooks[
          (Math.floor(i / 10) +
            (v.tone === "direct" ? 3 : v.tone === "friendly" ? 1 : 0)) %
            10
        ] +
        " " +
        question;
      const cta = calls[(+v.stage + Math.floor(i / 10)) % 3];
      const evidence = v.evidence?.trim() || "";
      let body = [focus, feature, action, evidence]
        .filter(Boolean)
        .join("\n\n");
      if (format === "hook") body = action;
      if (format === "pin")
        body = [focus, feature, action].join(" ").slice(0, 480);
      if (format === "post" && v.remix && input.length > 1)
        body = [focus, input[(i + 1) % input.length], feature, action].join(
          "\n\n",
        );
      if (format === "email")
        body = [
          t("أهلًا،", "Hi there,"),
          focus,
          action,
          feature,
          evidence,
          t(
            "خد وقتك في المقارنة قبل ما تختار.",
            "Take a moment to compare before you choose.",
          ),
        ]
          .filter(Boolean)
          .join("\n\n");
      if (format === "article")
        body = [
          focus,
          feature,
          ...(input.length ? input.slice(i + 1, i + 6) : []),
          ...[0, 1, 2].map((k) => angles[(index + k) % 10].slice(1).join("\n")),
          evidence,
        ]
          .filter(Boolean)
          .join("\n\n");
      if (format === "carousel")
        body = [focus, feature, action, evidence].filter(Boolean).join("\n\n");
      if (videoTypes.includes(format) && v.duration <= 15)
        body = [lead || p, benefit, question].join("\n\n");
      const item = {
        id: uid(),
        format,
        channel,
        angle,
        hook,
        body,
        cta,
        excerpt: lead,
        selected: true,
        date: day(
          output.filter((x) => x.channel === channel).length * v.gap,
          v.start + "T12:00",
        ),
        time: v.time,
      };
      if (videoTypes.includes(format)) item.seconds = +v.duration;
      output.push(item);
    }
  }
  if (!output.length) throw Error("empty");
  return output;
}
export function storyboard(post, v) {
  const t = (a, b) => (v.lang === "ar" ? a : b),
    d = +post.seconds || 30;
  const cuts = [0, 0.15, 0.37, 0.64, 0.84, 1].map((x) => Math.round(x * d));
  const lines = post.body.split(/\n+/).filter(Boolean);
  const actions = [
    [
      t("افتتاحية", "Hook"),
      t(
        "لقطة قريبة للوجه، نظرة مباشرة للكاميرا",
        "Close-up, direct eye contact",
      ),
      post.hook,
    ],
    [
      t("المشكلة", "Problem"),
      t(
        "لقطة من فوق الكتف للخطوة الصعبة",
        "Over-the-shoulder view of the difficult step",
      ),
      lines[0],
    ],
    [
      t("العرض", "Demo"),
      t(
        "لقطة قريبة للمنتج أثناء تنفيذ المهمة",
        "Close-up of the product in use",
      ),
      lines[1] || v.benefit,
    ],
    [
      t("المقارنة", "Comparison"),
      t(
        "زاوية ثابتة للنتيجة في نفس الإضاءة",
        "Static comparison under identical lighting",
      ),
      lines.slice(2).join(" ") ||
        t(
          "قارن النتيجة بطريقتك الحالية.",
          "Compare the outcome with your usual routine.",
        ),
    ],
    [
      t("الدعوة", "CTA"),
      t(
        "لقطة متوسطة مع إشارة باتجاه الرابط",
        "Medium shot, gesture toward the link",
      ),
      post.cta,
    ],
  ];
  return actions.map(([label, camera, voice], i) => ({
    label,
    camera,
    voice: voice || "",
    start: cuts[i],
    end: cuts[i + 1],
    overlay: i === 2 ? v.name : label,
  }));
}
export function timeline(scenes, duration) {
  return (
    scenes.length > 0 &&
    scenes[0].start === 0 &&
    scenes.at(-1).end === +duration &&
    scenes.every(
      (s, i) =>
        Number.isInteger(s.end) &&
        s.end > s.start &&
        s.voice.trim() &&
        (!i || s.start === scenes[i - 1].end),
    )
  );
}
export function subtitles(scenes) {
  const stamp = (n) =>
    "00:" +
    String(Math.floor(n / 60)).padStart(2, "0") +
    ":" +
    String(n % 60).padStart(2, "0") +
    ",000";
  return (
    scenes
      .map((s, i) =>
        [
          i + 1,
          stamp(s.start) + " --> " + stamp(s.end),
          s.voice.replace(/\s+/g, " ").trim(),
        ].join("\n"),
      )
      .join("\n\n") + "\n"
  );
}
export function promptShot(scene, v) {
  return [
    v.persona,
    v.location,
    v.name,
    scene.camera,
    "9:16 · " + (scene.end - scene.start) + "s",
    v.lang === "ar" ? "Egyptian Arabic" : "US English",
    "Dialogue — " + scene.voice,
    "Natural light, consistent appearance, real-time motion, keep product details accurate. No invented effects or embedded lettering.",
  ].join("\n");
}
export function release(db, v, posts) {
  if (
    !posts.length ||
    !secure(v.url) ||
    (v.param && new URL(v.url).searchParams.has(v.param))
  )
    throw Error("url");
  const slots = new Set(),
    runs = [];
  let next = db;
  for (const x of posts) {
    if (
      ![x.hook, x.body, x.cta, x.angle].every((s) => s.trim()) ||
      !x.time ||
      !x.date ||
      x.date < day() ||
      !Number.isFinite(Date.parse(x.date + "T" + x.time))
    )
      throw Error("fields");
    if (x.scenes && !timeline(x.scenes, x.seconds)) throw Error("timing");
    const k = x.channel + x.date + x.time;
    if (
      slots.has(k) ||
      db.content.some(
        (y) =>
          y.project === v.project &&
          y.channel === x.channel &&
          y.date === x.date &&
          y.time === x.time,
      )
    )
      throw Error("overlap");
    slots.add(k);
    if (db.content.some((y) => y.productionId === x.id))
      throw Error("duplicate");
  }
  for (const channel of new Set(posts.map((x) => x.channel))) {
    const items = posts
      .filter((x) => x.channel === channel)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    const run = buildRun(
      { ...v, id: v.product, channel, start: items[0].date, utm: false },
      items,
      v.lang === "ar",
    );
    run.content.forEach((c, i) => {
      const x = items[i];
      Object.assign(c, {
        productionId: x.id,
        format: x.format,
        cta: x.cta,
        duration: x.seconds || 0,
        language: v.lang,
        persona: v.persona,
        location: v.location,
        shoot: x.scenes ? JSON.stringify(x.scenes) : "",
      });
      if (x.format === "carousel") {
        const slides = [
          { title: x.hook, body: "" },
          ...x.body
            .split(/\n{2,}/)
            .filter(Boolean)
            .slice(0, 8)
            .map((body, j) => ({ title: x.angle + " · " + (j + 1), body })),
          {
            title: x.cta,
            body:
              v.lang === "ar"
                ? "قد أحصل على عمولة من الرابط."
                : "I may earn a commission from the link.",
          },
        ];
        const design = {
          theme: "paper",
          height: 1350,
          ar: v.lang === "ar",
          brand: v.brand,
          product: v.product,
          slides,
        };
        const id = uid();
        c.slidesId = id;
        (run.assets ??= []).push({
          id,
          kind: "file",
          project: v.project,
          product: v.product,
          name: x.hook,
          builder: "slides",
          design: JSON.stringify(design),
        });
      }
    });
    next = saveRun(next, run);
    runs.push(run.plans[0]);
  }
  return { next, runs };
}
export function creativeReport(db, rows, key, product, channel) {
  const posts = new Map(db.content.map((c) => [c.id, c]));
  const report = attribute(db, rows);
  const filter = (r) =>
    (!product || r.product === product) && (!channel || r.channel === channel);
  const matched = report.assigned.filter(filter).map((r) => {
    const c = posts.get(r.content);
    const label =
      key === "duration"
        ? c.duration
          ? c.duration + "s"
          : ""
        : key === "format"
          ? c.format
          : c[key];
    return { ...r, segment: label || "" };
  });
  const data = group(matched, "segment").map((s) => ({
    ...s,
    count: new Set(
      matched.filter((x) => x.segment === s.id).map((x) => x.content),
    ).size,
    range: interval(s.sales, s.clicks),
  }));
  return {
    data,
    missing: report.rest.filter(filter).length,
    matched,
    total: stats(matched),
  };
}
