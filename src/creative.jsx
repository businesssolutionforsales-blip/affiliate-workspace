import React, { useState, useEffect } from "react";
import { use, Card, Zero } from "./ui";
import { copy, csv, download } from "./manage";
import { SelectOffer } from "./offers";
import { day, uid, channels } from "./model";
import { classify } from "./engine";
import { get, set, del } from "idb-keyval";
import { Copy, Plus, Download, Upload, ArrowRight } from "lucide-react";
function buildIdeas(p, en) {
  const tr = (a, b) => (en ? b : a),
    g = classify([p.name, p.notes].join(" ")),
    audience = p.audience || g[1][+en],
    problem = p.problem || g[2][+en],
    benefit = p.benefit || g[3][+en],
    n = p.name;
  const scenes = tr(
    [
      [
        "الوقت",
        "كام دقيقة بتضيع كل مرة بسبب " + problem + "؟",
        "شغّل مؤقت وقارن نفس المهمة مع " + n + " وبدونه.",
        "سجّل فرق الوقت المعروض، حتى لو كان صفرًا.",
        "Pinterest",
      ],
      [
        "التكلفة",
        "قبل ما تدفع " +
          (p.price ? "$" + p.price : "ثمن " + n) +
          "، احسب التكلفة لكل استخدام.",
        "اعرض ثمن الشراء بجوار التكاليف المتكررة.",
        "اقسم الإجمالي على عدد الاستخدامات المتوقع واذكر افتراضاتك.",
        "YouTube",
      ],
      [
        "اعتراض",
        "لو أنت من " + audience + "، إيه اللي ممكن يخليك تستبعد " + n + "؟",
        "ابدأ بسبب حقيقي لعدم الشراء ووضّح لمين ينطبق.",
        "قارن الشرط بالمواصفات المنشورة.",
        "Instagram",
      ],
      [
        "المقارنة",
        "هتختار " + n + " ولا البديل اللي عندك؟",
        "قسّم الشاشة لنصفين واعرض نفس المهمة.",
        "استخدم نفس معيار التقييم للبديلين.",
        "YouTube",
      ],
      [
        "تجربة حقيقية",
        "إزاي تختبر " + n + " من أول استخدام؟",
        "صوّر البداية والخطوات في لقطة مستمرة.",
        "اعرض النتيجة الفعلية وحدود التجربة.",
        "TikTok",
      ],
      [
        "المبتدئ",
        "أول مرة تواجه " + problem + "؟ ابدأ بالسؤال ده.",
        "وضّح أهم شرط لازم يتوفر قبل الاستخدام.",
        "اربط كل خطوة بمرجع من دليل المنتج.",
        "Facebook",
      ],
      [
        "مراجعة",
        "3 حاجات تراجعها قبل اختيار " + n,
        "اعرض الملاءمة والسعر والدعم على ثلاث بطاقات.",
        "اذكر تواريخ الأسعار والسياسات.",
        "Google",
      ],
      [
        "الدليل",
        "هل الوعد في صفحة " + n + " بيتحقق في الواقع؟",
        "اعرض الادعاء بالنص ثم اختبره.",
        "ميّز بين وصف البائع وملاحظتك الفعلية.",
        "Instagram",
      ],
      [
        "قرار الشراء",
        "إمتى تأجل شراء " + n + "؟",
        "اعرض حالة ينفع فيها الحل المجاني وحالة تحتاج فيها المنتج.",
        "اختم بقائمة قرار من سؤالين.",
        "Email",
      ],
      [
        "تجنب خطأ",
        "قبل ما تعتمد على " + n + " راجع التفصيلة دي.",
        "اعرض خطأ شائعًا في الاستخدام ثم الطريقة الصحيحة.",
        "أعد التجربة مع تغيير خطوة واحدة فقط.",
        "Pinterest",
      ],
    ],
    [
      [
        "Time",
        "How much time does " + problem + " take every week?",
        "Time the same task with and without " + n + ".",
        "Show the measured difference, including zero.",
        "Pinterest",
      ],
      [
        "Cost",
        "Before spending " +
          (p.price ? "$" + p.price : "money on " + n) +
          ", calculate cost per use.",
        "Compare the upfront price with recurring costs.",
        "Divide total cost by estimated uses and state assumptions.",
        "YouTube",
      ],
      [
        "Objection",
        "What could make " + n + " a poor fit for " + audience + "?",
        "Start with one verified limitation and who it affects.",
        "Compare that requirement with the published specs.",
        "Instagram",
      ],
      [
        "Comparison",
        n + " or what you already own?",
        "Split the screen and show both doing the same job.",
        "Measure both alternatives against one criterion.",
        "YouTube",
      ],
      [
        "Demo",
        "How would you test " + n + " on day one?",
        "Show the steps in one continuous shot.",
        "Report the actual result and limitations.",
        "TikTok",
      ],
      [
        "Beginner",
        "New to " + problem + "? Start with this question.",
        "Explain the most important prerequisite.",
        "Reference the product guide for each step.",
        "Facebook",
      ],
      [
        "Review",
        "Three checks before choosing " + n,
        "Cover suitability, pricing and support.",
        "Date each price and policy.",
        "Google",
      ],
      [
        "Proof",
        "Does the claim on the " + n + " page hold up?",
        "Show the exact claim, then test it.",
        "Distinguish vendor claims from test results.",
        "Instagram",
      ],
      [
        "Decision",
        "When should you skip " + n + "?",
        "Contrast one free solution with one use case requiring this product.",
        "End with a two-question decision checklist.",
        "Email",
      ],
      [
        "Mistake",
        "Check this detail before relying on " + n + ".",
        "Show a common mistake and the corrected setup.",
        "Change only one step before retesting.",
        "Pinterest",
      ],
    ],
  );
  return scenes.map(([angle, hook, scene, proof, channel], i) => ({
    angle,
    hook,
    scene,
    proof,
    channel,
    audience,
    problem,
    benefit,
    cta: tr(
      [
        "شوف تفاصيل التجربة من الرابط.",
        "راجع السعر الحالي وشروط العرض.",
        "قارن المواصفات باحتياجك قبل القرار.",
        "شوف المقارنة الكاملة.",
        "افتح الدليل وراجع الخطوات.",
      ][i % 5],
      [
        "Check the full test via the link.",
        "Review current pricing and terms.",
        "Match the specs to your needs.",
        "Read the full comparison.",
        "Open the guide and follow the steps.",
      ][i % 5],
    ),
    test: tr(
      [
        "سؤال مقابل رقم في البداية",
        "مقارنة مقابل عرض منفرد",
        "دعوة قصيرة مقابل تفصيلية",
        "لقطة قريبة مقابل شاشة مقسومة",
        "عرض الدليل أولًا مقابل عرضه في النهاية",
      ][i % 5],
      [
        "Question vs number",
        "Comparison vs single demo",
        "Short vs detailed CTA",
        "Close-up vs split screen",
        "Evidence first vs last",
      ][i % 5],
    ),
  }));
}
const formats = [
  "Reels",
  "Pinterest",
  "UGC",
  "SEO",
  "Facebook",
  "Email",
  "Hooks",
  "CTA",
  "YouTube",
  "Prompts",
];
const amounts = [30, 30, 15, 10, 20, 10, 50, 30, 10, 10];
export function Creative({ angles = false }) {
  const ctx = use(),
    { ar, t, filter, db, commit, go, edit, notify, focus } = ctx,
    offers = filter("products");
  const [id, pick] = useState(focus || offers[0]?.id || ""),
    [en, lang] = useState(!ar),
    [date, start] = useState(day()),
    [format, choose] = useState(0),
    [limit, more] = useState(10),
    [tone, style] = useState(0),
    [country, market] = useState("US"),
    [active, select] = useState(-1);
  const p = offers.find((x) => x.id === id) || offers[0];
  if (!p)
    return (
      <Zero
        action={
          <button onClick={() => edit("products")}>
            {t("إضافة منتج", "Add offer")}
          </button>
        }
      />
    );
  const tr = (a, b) => (en ? b : a),
    ideas = buildIdeas(p, en),
    disclosure = tr(
      "قد أحصل على عمولة إذا اشتريت من الرابط.",
      "I may earn a commission if you purchase through this link.",
    );
  function make(k, i) {
    const j = active < 0 ? i % 10 : active,
      w = Math.floor(i / 10),
      a = ideas[j];
    const hook = [
      a.hook,
      tr("سؤال من ", "A question from ") + a.audience + " · " + a.hook,
      tr("تجربة خطوة بخطوة", "Step-by-step test") +
        " · " +
        a.angle +
        " / " +
        p.name,
      tr("أهم قرار قبل الشراء", "Before buying") + " · " + a.hook,
      tr("لو رجعنا لأول يوم", "Back to day one") + " · " + a.hook,
    ][w];
    const alt = tr(
      [
        "اختبر بنفسك وخد قرارك.",
        "احفظها وارجع للمواصفات.",
        "ابدأ بالنسخة المناسبة لاستخدامك.",
        "قارن بالتكلفة الشهرية.",
        "راجع شروط الخدمة قبل الطلب.",
      ][j % 5],
      [
        "Try the check yourself.",
        "Save this spec checklist.",
        "Choose the version that fits your use.",
        "Compare the monthly cost.",
        "Read the terms before ordering.",
      ][j % 5],
    );
    const cta = [a.cta, alt, tr("لو ده يهمك، ", "If this matters, ") + a.cta][
      w % 3
    ];
    const voice = tr(
      ["شرح مباشر", "حكي من موقف يومي", "خبير يراجع الدليل"][tone],
      ["Direct explanation", "Everyday story", "Evidence review"][tone],
    );
    const launch =
      tr(
        ["خلينا نختبر", "تخيّل الموقف ده مع", "السؤال اللي هنراجعه بالأرقام عن"][
          tone
        ],
        [
          "Let’s test",
          "Picture this scenario with",
          "Here is the question we can measure about",
        ][tone],
      ) +
      " " +
      p.name +
      " · " +
      a.problem;
    const shot = tr(
      [
        "لقطة قريبة",
        "لقطة من أعلى",
        "شاشة مقسومة",
        "تصوير من منظور المستخدم",
        "شاشة شرح",
      ][w],
      ["Close-up", "Top-down", "Split screen", "POV", "Screen recording"][w],
    );
    const body = [
      [
        "0–3s · " + hook,
        "3–12s · " + shot + " / " + a.scene,
        "12–22s · " + launch,
        "22–30s · " + a.proof,
        cta,
      ],
      [
        hook,
        "2:3 · " + shot,
        a.scene,
        p.name + " | " + a.angle + " | " + a.audience,
        launch,
        cta,
      ],
      [
        hook,
        "0–5s · " + launch,
        "5–18s · " + shot + " / " + a.scene,
        "18–26s · " + a.proof,
        "26–30s · " + cta,
      ],
      [
        "H1 · " + hook,
        "H2 · " + a.problem,
        "H2 · " + a.scene,
        "H2 · " + a.proof,
        "FAQ · " + ideas[(j + 1) % 10].hook,
        cta,
      ],
      [hook, launch, a.scene, a.proof, cta],
      [
        tr("العنوان", "Subject") + " · " + hook,
        tr("معاينة", "Preview") + " · " + a.angle,
        launch,
        a.proof,
        cta,
      ],
      [hook],
      [cta + " · " + p.name + " / " + a.angle],
      [
        hook,
        "00:00 " + launch,
        "00:30 " + a.scene,
        "02:10 " + a.proof,
        "04:00 " + ideas[(j + 2) % 10].hook,
        "05:00 " + cta,
      ],
      [
        tr(
          "صمّم فيديو عموديًا واقعيًا مدته 15 ثانية عن ",
          "Create a realistic 15-second vertical video featuring ",
        ) + p.name,
        shot,
        a.scene,
        a.proof,
        tr(
          "إضاءة طبيعية مع الحفاظ على مواصفات المنتج المرجعي. تجنّب النتائج المختلقة.",
          "Natural light. Match the reference product accurately. Avoid fabricated outcomes.",
        ),
      ],
    ][k];
    const channel = [
      "Instagram",
      "Pinterest",
      "TikTok",
      "Google",
      "Facebook",
      "Email",
      a.channel,
      a.channel,
      "YouTube",
      a.channel,
    ][k];
    const notes = [
      formats[k] + " · " + country + " · " + voice,
      ...body,
      ...([6, 7, 9].includes(k) ? [] : [disclosure]),
      a.benefit,
    ].join("\n");
    return {
      name: (formats[k] + " " + (i + 1) + " · " + (k === 7 ? cta : hook)).slice(
        0,
        175,
      ),
      notes,
      channel,
      product: p.id,
      project: p.project,
      hook,
      angle: a.angle,
      date: day(i, date + "T12:00"),
      stage: "idea",
    };
  }
  const batch = Array.from(
    { length: active < 0 ? amounts[format] : Math.ceil(amounts[format] / 10) },
    (_, i) => make(format, active < 0 ? i : 10 * i),
  );
  function add(items) {
    const batch = items
      .filter(
        (r) =>
          !db.content.some(
            (x) =>
              x.name === r.name &&
              x.date === r.date &&
              x.product === p.id &&
              x.notes === r.notes,
          ),
      )
      .map((x) => ({ ...x, id: uid() }));
    if (!batch.length) return notify(t("مضافة من قبل", "Already added"));
    if (commit({ ...db, content: [...batch, ...db.content] })) go("content");
  }
  return (
    <>
      <Card
        title={
          angles
            ? t("10 زوايا قابلة للاختبار", "10 testable angles")
            : t("مصنع المحتوى", "Content factory")
        }
        extra={
          <button onClick={() => edit("products", p)}>
            {t("تخصيص المنتج", "Customize offer")}
          </button>
        }
      >
        <div className="toolfields">
          <SelectOffer value={p.id} set={pick} />
          <select value={+en} onChange={(e) => lang(!!+e.target.value)}>
            <option value={0}>العربية</option>
            <option value={1}>English</option>
          </select>
          {!angles && (
            <>
              <input
                value={country}
                placeholder={t("الدولة", "Market")}
                onChange={(e) => market(e.target.value)}
              />
              <select value={tone} onChange={(e) => style(+e.target.value)}>
                {t(
                  ["مباشر", "قصصي", "تحليلي"],
                  ["Direct", "Story", "Analytical"],
                ).map((x, i) => (
                  <option key={x} value={i}>
                    {x}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={date}
                onChange={(e) => start(e.target.value || day())}
              />
              <select value={active} onChange={(e) => select(+e.target.value)}>
                <option value="-1">{t("كل الزوايا", "All angles")}</option>
                {ideas.map((a, i) => (
                  <option key={i} value={i}>
                    {a.angle}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>
        <p>
          {t(
            "مسودات وقوالب محلية. راجع الدليل والإفصاح والمواصفات قبل النشر.",
            "Local drafts and templates. Check evidence, disclosures and specs before publishing.",
          )}
        </p>
        {!angles ? (
          <>
            <div className="row wrap">
              {formats.map((x, i) => (
                <button
                  key={i}
                  className={format === i ? "primary" : ""}
                  onClick={() => {
                    choose(i);
                    more(10);
                  }}
                >
                  {x} · {active < 0 ? amounts[i] : Math.ceil(amounts[i] / 10)}
                </button>
              ))}
            </div>
            <div className="row wrap bar">
              <button onClick={() => add(batch)}>
                <Plus size={14} />
                {t("إضافة الدفعة للتقويم", "Schedule batch")} ({batch.length})
              </button>
              <button onClick={() => csv(formats[format], batch)}>CSV</button>
              <button
                onClick={() =>
                  csv(
                    "creative-pack",
                    formats.flatMap((x, k) =>
                      Array.from({ length: amounts[k] }, (_, i) => make(k, i)),
                    ),
                  )
                }
                disabled={active !== -1}
              >
                <Download size={16} />
                {t("كل القوالب", "All templates")} · 215
              </button>
              <button onClick={() => go("advisor", p.id)}>
                {t("كتابة بالذكاء الاصطناعي", "AI writing")}
              </button>
            </div>
          </>
        ) : (
          <button onClick={() => csv("angles", ideas)}>CSV</button>
        )}
      </Card>
      {angles ? (
        <div className="cards">
          {ideas.map((a, i) => (
            <Card key={i} title={a.angle} extra={<small>{a.channel}</small>}>
              <small>{a.audience}</small>
              <h3>{a.hook}</h3>
              <p>
                {a.scene} {a.proof}
              </p>
              <p>{a.cta}</p>
              <div className="item">{a.test}</div>
              <div className="row wrap bar">
                <button
                  onClick={() =>
                    edit("content", {
                      ...make(0, i),
                      channel: a.channel,
                      test: a.test,
                    })
                  }
                >
                  {t("مسودة", "Draft")}
                </button>
                <button onClick={() => copy(Object.values(a).join("\n"), ctx)}>
                  <Copy size={14} />
                </button>
                <button
                  onClick={() => {
                    let test = p.name + " · " + a.angle + " · " + day();
                    add(
                      ["A", "B"].map((x, b) => ({
                        ...make(0, i),
                        name: test + " " + x,
                        channel: a.channel,
                        test,
                        hook: b ? ideas[(i + 1) % 10].hook : a.hook,
                        notes: make(0, i).notes.replace(
                          a.hook,
                          b ? ideas[(i + 1) % 10].hook : a.hook,
                        ),
                      })),
                    );
                  }}
                >
                  A/B
                </button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card title={formats[format]}>
          {batch.slice(0, limit).map((r, i) => (
            <div key={i} className="row item">
              <details className="grow">
                <summary>{r.name}</summary>
                <div className="pre">{r.notes}</div>
              </details>
              <button onClick={() => copy(r.notes, ctx)}>
                <Copy size={15} />
              </button>
              <button onClick={() => edit("content", r)}>
                <Plus size={15} />
              </button>
            </div>
          ))}
          {limit < batch.length && (
            <button onClick={() => more(limit + 10)}>
              {t("المزيد", "More")}
            </button>
          )}
        </Card>
      )}
    </>
  );
}
const readFile = (file) =>
  new Promise((resolve, reject) => {
    let reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
export async function backup(db, mode) {
  const files = {};
  for (const r of db.assets)
    if (r.fileKey) {
      const f = await get(mode + "/" + r.fileKey);
      if (!f) throw Error();
      files[r.fileKey] = await readFile(f);
    }
  download(
    "affios-" + mode + "-" + day() + ".json",
    JSON.stringify({ db, mode, version: 1, files }),
  );
}
export async function recover(data) {
  const staging = [];
  for (let r of data.db.assets)
    if (r.fileKey) {
      if (!/^[a-f0-9-]{36}$/.test(r.fileKey)) throw Error();
      let src = data.files?.[r.fileKey];
      if (typeof src !== "string" || !/^data:[\w.+/-]*;base64,/.test(src))
        throw Error();
      let f = await (await fetch(src)).blob();
      r.fileKey = uid();
      staging.push([data.mode + "/" + r.fileKey, f]);
    }
  for (const [k, f] of staging) await set(k, f);
}
function Media({ item }) {
  const { mode, t, notify } = use(),
    [url, setURL] = useState("");
  useEffect(() => {
    let active = true,
      path;
    if (item.fileKey)
      get(mode + "/" + item.fileKey)
        .then((file) => {
          if (active && file) {
            path = URL.createObjectURL(file);
            setURL(path);
          }
        })
        .catch(() => notify(t("تعذر فتح الملف", "Cannot open file")));
    return () => {
      active = false;
      if (path) URL.revokeObjectURL(path);
    };
  }, [item.fileKey, mode]);
  if (!url) return null;
  return (
    <div className="stack">
      {/^image\/(png|jpeg|webp|gif)$/.test(item.mediaType) ? (
        <img className="thumb" src={url} alt="" />
      ) : item.mediaType?.startsWith("video/") ? (
        <video controls preload="metadata" src={url} />
      ) : item.mediaType?.startsWith("audio/") ? (
        <audio controls src={url} />
      ) : null}
      <a href={url} download={item.fileName}>
        <Download size={15} /> {item.fileName} · {Math.ceil(item.bytes / 1024)}{" "}
        KB
      </a>
    </div>
  );
}
export function Library({ swipe = false }) {
  const ctx = use(),
    { t, filter, db, edit, mode, commit, notify, l } = ctx,
    [q, search] = useState(""),
    [id, pick] = useState(""),
    [channel, choose] = useState(""),
    [project, dest] = useState(filter("projects")[0]?.id || ""),
    [loading, busy] = useState(false);
  const items = filter("assets").filter(
    (r) =>
      (swipe ? r.kind === "inspiration" : r.kind !== "inspiration") &&
      (!id || r.product === id) &&
      (!channel || r.channel === channel) &&
      [r.name, r.notes, r.tags, r.angle, r.niche]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  async function upload(e) {
    const files = Array.from(e.target.files);
    e.target.value = "";
    if (!files.length) return;
    if (files.reduce((n, f) => n + f.size, 0) > 30 * 1024 * 1024)
      return notify(t("حد الدفعة 30 ميجابايت", "30 MB per batch"));
    busy(true);
    const created = [];
    try {
      for (let file of files) {
        const fileKey = uid();
        await set(mode + "/" + fileKey, file);
        created.push({
          id: uid(),
          name: file.name,
          project,
          product: id,
          fileKey,
          bytes: file.size,
          fileName: file.name,
          mediaType: file.type,
          kind: "localFile",
        });
      }
      if (!commit({ ...db, assets: [...created, ...db.assets] })) throw Error();
    } catch {
      await Promise.all(created.map((r) => del(mode + "/" + r.fileKey)));
      notify(
        t(
          "تعذر حفظ الدفعة. راجع المساحة المتاحة.",
          "Upload failed. Check storage.",
        ),
      );
    } finally {
      busy(false);
    }
  }
  return (
    <>
      <Card
        title={
          swipe
            ? t("حفظ الأفكار والمراجع", "Reference collection")
            : t("ملفات العمل", "Project files")
        }
        extra={
          <button
            onClick={() =>
              edit("assets", {
                kind: swipe ? "inspiration" : "file",
                product: id,
                project,
              })
            }
          >
            <Plus size={15} />
            {t("إضافة مرجع", "New reference")}
          </button>
        }
      >
        <div className="row wrap bar">
          <input
            value={q}
            className="grow"
            placeholder={t(
              "بحث بالعنوان أو التخصص أو الزاوية أو الوسم",
              "Title, niche, angle or tag",
            )}
            onChange={(e) => search(e.target.value)}
          />
          <SelectOffer
            value={id}
            blank={t("كل المنتجات", "All products")}
            set={(v) => {
              pick(v);
              if (v) dest(db.products.find((x) => x.id === v).project);
            }}
          />
          {swipe ? (
            <select value={channel} onChange={(e) => choose(e.target.value)}>
              <option value="">{t("كل المنصات", "All channels")}</option>
              {channels.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          ) : (
            <>
              <select
                value={project}
                onChange={(e) => {
                  dest(e.target.value);
                  pick("");
                }}
              >
                {filter("projects").map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              {project && (
                <label className="btn">
                  <Upload size={16} />
                  {loading ? "…" : t("رفع ملفات محلية", "Attach files")}
                  <input
                    hidden
                    disabled={loading}
                    type="file"
                    multiple
                    onChange={upload}
                  />
                </label>
              )}
            </>
          )}
        </div>
        {!swipe && (
          <p>
            {t(
              "الملفات على هذا المتصفح فقط. حد الدفعة 30 ميجابايت. اختر المنتج قبل الرفع لربط الملفات به. نسخة الإعدادات تشمل المرفقات.",
              "Files stay in this browser. Choose an offer before uploading. Backups include attachments. 30 MB per batch.",
            )}
          </p>
        )}
      </Card>
      {items.length ? (
        <div className="cards">
          {items.map((r) => (
            <Card
              key={r.id}
              title={r.name}
              extra={
                <button onClick={() => edit("assets", r)}>
                  {t("تعديل", "Edit")}
                </button>
              }
            >
              {[
                "pages",
                "slides",
                "canvas",
                "tracker",
                "rules",
                "batch",
                "ugc",
                "remix",
                "rivals",
                "radar",
              ].includes(r.builder) && (
                <button
                  className="primary"
                  onClick={() => ctx.go(r.builder, r.id)}
                >
                  {t("فتح التصميم", "Open design")}
                </button>
              )}
              <Media item={r} />
              <small>
                {[
                  l(r.kind),
                  r.channel,
                  r.niche,
                  r.tags,
                  r.angle,
                  db.products.find((p) => p.id === r.product)?.name,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
              {r.url && (
                <p>
                  <a href={r.url} target="_blank" rel="noreferrer">
                    {new URL(r.url).hostname} ↗
                  </a>
                </p>
              )}
              <p className="pre">{r.notes}</p>
              <div className="row wrap">
                <button
                  onClick={() =>
                    edit("content", {
                      project: r.project,
                      product: r.product,
                      channel: r.channel,
                      angle: r.angle,
                      name: r.name,
                      notes: swipe
                        ? [
                            t("الفكرة الأساسية", "Core concept"),
                            r.angle || r.name,
                            t(
                              "اكتب افتتاحية جديدة، واختبر الفكرة بمثال من منتجك، وأضف دليلك الخاص.",
                              "Write a new hook, demonstrate with your own product, and add original evidence.",
                            ),
                            r.url,
                          ].join("\n")
                        : r.notes,
                    })
                  }
                >
                  {t("تحويل لمسودة", "Create draft")}
                </button>
                {r.notes && (
                  <button onClick={() => copy(r.notes, ctx)}>
                    <Copy size={15} />
                  </button>
                )}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Zero />
      )}
    </>
  );
}
