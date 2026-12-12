import { score as readiness } from "./engine";
import { Journey, conversion } from "./funnels";
import React, { useState } from "react";
import {
  ArrowRight,
  Plus,
  Copy,
  Download,
  Sparkles,
  Target,
  Activity,
  Check,
  SlidersHorizontal,
} from "lucide-react";
import { use, Card, Totals, Zero, fmt, cash, num, colors } from "./ui";
import { day, group, stats, forecast, reverse, uid, channels } from "./model";
import { csv, copy, Collection } from "./manage";
function Numbers({ v, set, keys }) {
  let { l } = use();
  return (
    <div className="fields">
      {keys.split(" ").map((k) => (
        <label key={k}>
          {l(k)}
          <input
            dir="ltr"
            type="number"
            step="any"
            min="0"
            value={v[k]}
            onChange={(e) =>
              set({
                ...v,
                [k]:
                  e.target.value === ""
                    ? ""
                    : Math.min(
                        ["ctr", "bridge", "cvr"].includes(k) ? 100 : 1e10,
                        Math.max(0, +e.target.value),
                      ),
              })
            }
          />
        </label>
      ))}
    </div>
  );
}
export function Simulator({ target }) {
  const { t, l, edit, filter } = use(),
    [v, set] = useState({
      goal: 3000,
      fee: 50,
      cvr: 2,
      ctr: 1,
      days: 30,
      views: 100000,
      cpc: 0.4,
      fixed: 100,
      bridge: 75,
    }),
    [factor, scale] = useState(100);
  const [stages, setStages] = useState([
    { id: "bridge", name: t("نقرات زر العرض", "Offer CTA"), rate: 75 },
  ]);
  const [selectedProduct, selectProduct] = useState(null);
  const keys = target
      ? "goal fixed fee days ctr cvr"
      : "views ctr cvr fee cpc fixed",
    out = target
      ? "sales clicks views daily"
      : "visits clicks sales revenue cost net roi limit";
  const calc = (f) =>
      target
        ? reverse({ ...v, cvr: Math.min(100, v.cvr * f) })
        : forecast({ ...v, bridge: conversion(stages), views: v.views * f }),
    data = calc(factor / 100);
  const steps = target
    ? ["daily", "sales", "clicks", "views"]
    : ["views", "visits", "clicks", "sales"];
  return (
    <>
      {!target && (
        <Journey stages={stages} setStages={setStages} visits={data.visits} />
      )}
      <div className="two equal">
        <Card title={t("افتراضات الخطة", "Assumptions")}>
          <select
            defaultValue=""
            onChange={(e) => {
              const p = filter("products").find((p) => p.id === e.target.value);
              selectProduct(p);
              if (p) set({ ...v, fee: p.fee, cvr: p.cvr });
            }}
          >
            <option value="">
              {t("استيراد افتراضات منتج", "Load product assumptions")}
            </option>
            {filter("products").map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <Numbers {...{ v, set, keys }} />
          <p>
            {target
              ? t(
                  "أدخل هدف الربح بعد خصم التكاليف.",
                  "Enter desired profit after costs.",
                )
              : t(
                  "للتوجيه المباشر اختر قالب Direct. التكلفة لكل زيارة قبل صفحة الوسيط.",
                  "Use Direct to skip intermediate steps. CPC is per initial visit.",
                )}
          </p>
        </Card>
        <Card
          title={t("محاكاة النمو", "Scenario")}
          extra={
            <button onClick={() => scale(100)}>
              {t("إعادة ضبط", "Reset")}
            </button>
          }
        >
          <label>
            {t(
              target ? "تغيير معدل التحويل" : "تغيير حجم المشاهدات",
              target ? "Change conversion rate" : "Scale views",
            )}{" "}
            · {factor}%
            <input
              type="range"
              min="10"
              max="300"
              step="5"
              value={factor}
              onChange={(e) => scale(+e.target.value)}
            />
          </label>
          {data ? (
            <>
              {steps.map((k, i) => (
                <div
                  key={k}
                  className="step"
                  style={{
                    width: 100 - i * 10 + "%",
                    background: colors[0] + ["42", "35", "28", "18"][i],
                  }}
                >
                  {l(k)} <b dir="ltr">{num(data[k])}</b>
                </div>
              ))}
              <Totals
                keys={target ? "daily sales" : "revenue cost net roi limit"}
                data={data}
              />
              <button
                onClick={() =>
                  edit("plans", {
                    product: selectedProduct?.id,
                    project: selectedProduct?.project,
                    name: t("خطة نمو", "Growth plan") + " · " + day(),
                    notes:
                      (target
                        ? ""
                        : stages
                            .map((x) => x.name + " · " + x.rate + "%")
                            .join("\n") + "\n") +
                      keys
                        .split(" ")
                        .map((k) => l(k) + " " + v[k])
                        .join("\n") +
                      "\n× " +
                      factor +
                      "%\n" +
                      out
                        .split(" ")
                        .map((k) => l(k) + " " + fmt(k, data[k]))
                        .join("\n"),
                  })
                }
              >
                <Plus size={16} />
                {t("حفظ في الاستراتيجيات", "Save to strategies")}
              </button>
            </>
          ) : (
            <p>
              {t(
                "استخدم معدلات وأيامًا وعمولة أكبر من صفر",
                "Enter positive rates, days and commission",
              )}
            </p>
          )}
        </Card>
      </div>
      <Card title={t("مقارنة السيناريوهات", "Scenario comparison")}>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>{target ? l("cvr") : l("views")}</th>
                {out.split(" ").map((k) => (
                  <th key={k}>{l(k)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[0.75, 1, 1.25].map((f) => {
                let d = calc(f);
                return (
                  d && (
                    <tr key={f}>
                      <td>
                        {target
                          ? num(Math.min(100, v.cvr * f)) + "%"
                          : num(v.views * f)}
                      </td>
                      {out.split(" ").map((k) => (
                        <td key={k}>
                          <bdi>{fmt(k, d[k])}</bdi>
                        </td>
                      ))}
                    </tr>
                  )
                );
              })}
            </tbody>
          </table>
        </div>
        <p>
          {t(
            "النتائج تقديرية بافتراض ثبات باقي المعدلات. المبيعات الكسرية متوسط متوقع.",
            "Estimates hold other rates fixed. Fractional sales represent expectations.",
          )}
        </p>
      </Card>
    </>
  );
}
export function Breakdown({ lab }) {
  const { t, rows, l, db, edit } = use(),
    [key, set] = useState(lab ? "content" : "channel"),
    [sort, order] = useState("net"),
    [test, choose] = useState("");
  const tests = [...new Set(rows.map((x) => x.test).filter(Boolean))];
  const data = rows.filter((x) => !test || x.test === test),
    groups = group(data, key).sort(
      (a, b) => (b[sort] ?? -Infinity) - (a[sort] ?? -Infinity),
    );
  const cols =
      "net revenue cost sales clicks views ctr cvr epc roi rpm hourly".split(
        " ",
      ),
    ref = {
      content: "content",
      link: "links",
      project: "projects",
      product: "products",
      account: "accounts",
    }[key],
    name = (id) =>
      (ref ? db[ref].find((x) => x.id === id)?.name : id) ||
      t("غير منسوب", "Unattributed");
  return (
    <>
      <Totals data={stats(data)} keys="net roi ctr cvr epc hourly" />
      <Card
        title={
          lab
            ? t("اختبار الزوايا والنسخ", "Creative comparisons")
            : t("تقرير الربحية", "Profitability report")
        }
        extra={
          <button
            onClick={() =>
              csv(
                "performance",
                groups.map((g) => ({ ...g, name: name(g.id) })),
              )
            }
            disabled={!groups.length}
          >
            <Download size={16} />
            CSV
          </button>
        }
      >
        <div className="row wrap bar">
          {lab && (
            <select value={test} onChange={(e) => choose(e.target.value)}>
              <option value="">{t("كل التجارب", "All experiments")}</option>
              {tests.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          )}
          <select value={key} onChange={(e) => set(e.target.value)}>
            {(lab
              ? ["content", "angle", "test", "channel"]
              : [
                  "channel",
                  "network",
                  "project",
                  "product",
                  "content",
                  "link",
                  "account",
                  "date",
                ]
            ).map((k) => (
              <option key={k} value={k}>
                {l(k)}
              </option>
            ))}
          </select>
          <select value={sort} onChange={(e) => order(e.target.value)}>
            {cols.map((k) => (
              <option value={k} key={k}>
                ↓ {l(k)}
              </option>
            ))}
          </select>
        </div>
        {groups.length ? (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>{l(key)}</th>
                  {cols.map((k) => (
                    <th key={k} onClick={() => order(k)}>
                      {l(k)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {groups.map((g) => (
                  <tr key={g.id}>
                    <td>
                      <bdi>{name(g.id)}</bdi>
                    </td>
                    {cols.map((k) => (
                      <td className={k === sort ? "accent" : ""} key={k}>
                        <bdi>{fmt(k, g[k])}</bdi>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Zero />
        )}
        {lab && (
          <>
            <p>
              {t(
                "أنشئ قطعتين بنفس اسم التجربة وغيّر زاوية واحدة فقط. اربط كل نسخة بسجل نتائج مستقل. الترتيب وصفي ولا يثبت تفوقًا إحصائيًا.",
                "Give two pieces the same experiment name and change one angle. Log results separately. Ranking is descriptive, not statistical proof.",
              )}
            </p>
            <button onClick={() => edit("content", { test })}>
              <Plus size={16} />
              {t("إضافة نسخة", "Add variation")}
            </button>
          </>
        )}
      </Card>
    </>
  );
}
export function Research() {
  const { t, filter, rows, edit, l } = use(),
    [min, set] = useState(0),
    [query, search] = useState(""),
    [selected, pick] = useState([]);
  const data = filter("products")
    .map((p) => {
      let real = stats(rows.filter((r) => r.product === p.id)),
        epc = (p.fee * p.cvr) / 100;
      return {
        ...p,
        epc,
        real,
        score: readiness(p).total,
      };
    })
    .filter(
      (p) =>
        p.fee >= min &&
        [p.name, p.network, p.audience, p.problem]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((a, b) => b.score - a.score);
  return (
    <>
      <Card
        title={t("ترتيب الفرص", "Opportunity ranking")}
        extra={
          <button onClick={() => edit("products")}>
            <Plus size={16} />
            {l("product")}
          </button>
        }
      >
        <div className="row wrap bar">
          <input
            className="grow"
            value={query}
            placeholder={t(
              "اسم المنتج، الشبكة أو الجمهور",
              "Product, network or audience",
            )}
            onChange={(e) => search(e.target.value)}
          />
          <label>
            {t("أقل عمولة بالدولار", "Min. fee in USD")}
            <input
              type="number"
              min="0"
              value={min}
              onChange={(e) => set(e.target.value)}
            />
          </label>
        </div>
        <p>
          {t(
            "تقييم تقديري من بياناتك. الطلب 25 نقطة، سهولة المنافسة 20، العائد المتوقع للنقرة 25، الكوكيز 10 واكتمال البيانات 20. اختر حتى 5 للمقارنة.",
            "Based on your inputs. Demand 25, competition fit 20, estimated EPC 25, cookies 10, completeness 20. Select up to five.",
          )}
        </p>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {[
                  "",
                  l("product"),
                  l("network"),
                  l("fee"),
                  l("cookie"),
                  t("EPC متوقع", "Projected EPC"),
                  t("EPC فعلي", "Actual EPC"),
                  "/100",
                ].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((p) => (
                <tr key={p.id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selected.includes(p.id)}
                      disabled={
                        !selected.includes(p.id) && selected.length >= 5
                      }
                      onChange={(e) =>
                        pick(
                          e.target.checked
                            ? [...selected, p.id]
                            : selected.filter((x) => x !== p.id),
                        )
                      }
                    />
                  </td>
                  <td
                    onClick={() =>
                      edit(
                        "products",
                        filter("products").find((x) => x.id === p.id),
                      )
                    }
                  >
                    {p.name}
                  </td>
                  <td>{p.network}</td>
                  <td>{cash(p.fee)}</td>
                  <td>{p.cookie}</td>
                  <td>{cash(p.epc)}</td>
                  <td>{cash(p.real.epc)}</td>
                  <td className="win">{p.score}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!data.length && <Zero />}
      </Card>
      <div className="cards">
        {data
          .filter((p) => selected.includes(p.id))
          .map((p) => (
            <Card title={p.name} key={p.id}>
              <Totals data={p.real} keys="clicks sales net roi" />
              <p>
                {p.audience} · {p.problem}
              </p>
              <p>{p.benefit}</p>
              <p>
                {!p.real.clicks
                  ? t(
                      "ابدأ باختبار محدود لتقدير العائد الفعلي.",
                      "Run a small test to measure EPC.",
                    )
                  : p.real.epc < p.epc
                    ? t(
                        "العائد أقل من الافتراض. راجع تطابق الجمهور والعرض.",
                        "EPC below assumptions. Check audience fit.",
                      )
                    : t(
                        "العائد يحقق الافتراض. تحقق من ثباته عبر فترات مختلفة.",
                        "EPC meets assumptions. Check repeatability.",
                      )}
              </p>
              <button
                onClick={() =>
                  edit("tasks", {
                    project: p.project,
                    name: t("اختبار عرض ", "Test offer ") + p.name,
                  })
                }
              >
                {t("إضافة مهمة", "Create task")}
              </button>
            </Card>
          ))}
      </div>
    </>
  );
}
export function Doctor() {
  const { t, rows, previous, edit, db, pid } = use(),
    [goal, set] = useState({ ctr: 1, cvr: 2 });
  const s = stats(rows),
    p = stats(previous);
  const issues = [
    [
      !s.views || !s.clicks,
      t(
        "راجع اكتمال تسجيل المشاهدات والنقرات واختبر الرابط.",
        "Check view and click tracking and test the destination.",
      ),
    ],
    [
      s.ctr !== null && s.ctr < goal.ctr,
      t(
        "اختبر دعوة واحدة واضحة للنقر مع تثبيت العرض.",
        "Test one clear call to action while holding the offer fixed.",
      ),
    ],
    [
      s.cvr !== null && s.cvr < goal.cvr,
      t(
        "قارن وعد المحتوى بأول شاشة في صفحة البيع وافحص سهولة الدفع.",
        "Compare the pitch with the first screen of the offer and check checkout friction.",
      ),
    ],
    [
      s.net < 0,
      t(
        "افصل تكلفة الزيارات عن الإنتاج وحدد المنصات الخاسرة قبل زيادة الإنفاق.",
        "Separate traffic and production costs. Find loss-making channels before scaling.",
      ),
    ],
    [
      s.pending > 0,
      t("راجع مواعيد اعتماد العمولات المعلقة.", "Review pending payout dates."),
    ],
    [
      s.revenue < p.revenue && s.clicks < p.clicks,
      t(
        "راجع مصادر النقرات التي تراجعت عن الفترة السابقة.",
        "Look for sources losing clicks compared with the prior period.",
      ),
    ],
    [
      s.rejected > 0,
      t(
        "تحقق من أسباب رفض العمولات في تقرير الشبكة.",
        "Check declined commission reasons in network reports.",
      ),
    ],
  ]
    .filter(([yes]) => yes)
    .map((x) => x[1]);
  if (!issues.length)
    issues.push(
      t(
        "كرر أفضل زاوية مع جمهور مماثل وراقب صافي الربح.",
        "Retest your top angle with a similar audience and monitor net profit.",
      ),
    );
  return (
    <>
      <Totals data={s} keys="views clicks sales ctr cvr net" />
      <Card title={t("المعدلات المستهدفة", "Target rates")}>
        <Numbers v={goal} set={set} keys="ctr cvr" />
        <p>
          {t(
            "التشخيص يقترح اختبارات بناءً على أهدافك، ولا يحدد السبب بشكل قاطع.",
            "Recommendations are hypotheses based on these thresholds.",
          )}
        </p>
      </Card>
      <Card title={t("اختبارات مقترحة", "Suggested tests")}>
        {issues.map((name, i) => (
          <div key={i} className="row item">
            <Activity size={17} className="accent" />
            <span className="grow">{name}</span>
            <button onClick={() => edit("tasks", { name, date: day(i) })}>
              <Plus size={16} />
              {t("مهمة", "Task")}
            </button>
          </div>
        ))}
      </Card>
    </>
  );
}
export function Studio({ plan = false }) {
  const ctx = use(),
    { t, filter, db, commit, notify, edit, go, ar } = ctx;
  let offers = filter("products");
  const [id, pick] = useState(ctx.focus || offers[0]?.id || ""),
    p = offers.find((x) => x.id === id),
    project = db.projects.find((x) => x.id === p?.project);
  const [channel, set] = useState(project?.channel || channels[0]),
    [start, date] = useState(day()),
    [en, lang] = useState(!ar),
    [hours, time] = useState(2),
    [budget, cost] = useState(0),
    [format, form] = useState("Reel"),
    [show, view] = useState(false),
    [count, size] = useState(7),
    [face, faceSet] = useState(false),
    [skill, skillSet] = useState(0),
    [market, setMarket] = useState(project?.market || "US"),
    [goal, setGoal] = useState(project?.goal || 1000);
  if (!p && plan && filter("plans").length) return <Collection type="plans" />;
  if (!p)
    return (
      <Zero
        action={
          <button onClick={() => edit("products")}>
            {t("أضف منتجًا للبدء", "Add a product first")}
          </button>
        }
      />
    );
  const tr = (a, b) => (en ? b : a),
    who = p.audience || tr("المشتري لأول مرة", "first-time buyers"),
    issue =
      p.problem ||
      tr("صعوبة اختيار المنتج المناسب", "choosing the right option"),
    benefit = p.benefit || tr("سهولة الاستخدام", "ease of use");
  const angles = tr(
    ["تجربة", "مقارنة", "تكلفة", "اعتراض", "شرح", "مراجعة", "قرار"],
    [
      "Demo",
      "Comparison",
      "Cost",
      "Objection",
      "Tutorial",
      "Review",
      "Decision",
    ],
  );
  const ideas = tr(
    [
      "هل " + p.name + " بيحل مشكلة " + issue + "؟",
      "قبل ما تختار " + p.name + " جرب تقارن الحاجتين دول",
      "هل " + p.name + " يستاهل سعره؟",
      "إمتى " + p.name + " مش مناسب ليك؟",
      "إزاي تختبر " + benefit + " بنفسك؟",
      "أول 3 حاجات تراجعها في " + p.name,
      "لو مكانك هسأل الأسئلة دي قبل الشراء",
    ],
    [
      "Can " + p.name + " help with " + issue + "?",
      "Compare these two details before choosing " + p.name,
      "Is " + p.name + " worth the price?",
      "Who should skip " + p.name + "?",
      "How to test " + benefit + " yourself",
      "Three things to check about " + p.name,
      "Questions I would ask before buying",
    ],
  );
  const scenes = tr(
    [
      "اعرض المشكلة في لقطة واحدة ثم اختبر المنتج على نفس المثال.",
      "قارن البديل بنفس ظروف الاستخدام واعرض الفرق القابل للقياس.",
      "احسب التكلفة لكل استخدام واشرح الافتراضات.",
      "اذكر حالة لا يناسبها المنتج وسببًا يمكن التحقق منه.",
      "نفّذ الخطوات على الشاشة واعرض النتيجة دون قص.",
      "اعرض ميزة وحدًا للاستخدام وأجب عن سؤال متكرر.",
      "لخص المواصفات والبدائل وخيارات الإرجاع من المصدر.",
    ],
    [
      "Show the problem then test the same case with the product.",
      "Compare an alternative under identical conditions and measure the difference.",
      "Calculate cost per use and show your assumptions.",
      "Identify a poor fit and provide a verifiable reason.",
      "Show each step and the uncut result.",
      "Show one feature, one limitation and answer a common question.",
      "Verify key specs, alternatives and return options at the source.",
    ],
  );
  const schedule = tr(
    [
      "راجع شروط الترويج وسجّل خصائص المنتج",
      "اجمع أسئلة الجمهور من التعليقات",
      "جهز رابط تتبع منفصل واختبره",
      "اكتب نسختين بنفس العرض وهوكين مختلفين",
      "أنتج نسخة وانشرها مع الإفصاح عن العمولة",
      "سجّل نتائج المحتوى وافحص مسار النقر",
      "قارن الربحية وحدد الاختبار التالي",
    ],
    [
      "Verify program terms and log product features",
      "Collect questions from real comments",
      "Test a dedicated tracking link",
      "Write two hooks for the same offer",
      "Produce and publish with affiliate disclosure",
      "Log results and verify click tracking",
      "Compare net results and design the next test",
    ],
  );
  schedule.push(
    ...tr(
      [
        "حدد اعتراضين متكررين على العرض",
        "اختر زاوية مقارنة مع بديل مباشر",
        "صوّر مقدمة تعرض المشكلة خلال أول 3 ثوانٍ",
        "جهز مقدمة ثانية تبدأ بعرض عملي",
        "انشر النسختين بتوقيت متقارب وروابط مختلفة",
        "راجع النقرات لكل ألف مشاهدة",
        "اختر النسخة المرشحة لإعادة الاختبار بناءً على العائد للنقرة",
        "حدّد أكبر نقطة فقد في الفانيل",
        "راجع سرعة تحميل صفحة الوسيط على الموبايل",
        "طابق العنوان مع وعد الفيديو",
        "جرّب دعوة أقصر للنقر",
        "اختبر ترتيب زر الانتقال للمنتج",
        "افحص حالات الرفض والعمولات المعلقة",
        "قارن صافي الربح بالفترة السابقة",
        "استخرج عناصر أفضل محتوى من تقرير الربحية",
        "حوّل النسخة الأفضل إلى مقارنة مصورة",
        "صمّم منشورًا يجيب عن سؤال متكرر",
        "جهز مقتطفًا قصيرًا بمنظور مختلف",
        "انشر على قناة ثانية برابط مستقل",
        "قارن العائد لكل ساعة إنتاج",
        "راجع الاستمرارية قبل زيادة الميزانية",
        "صدّر التقرير الشهري ونسخة البيانات",
        "حدد هدف الشهر القادم وخطة أول أسبوع",
      ],
      [
        "Identify two recurring objections",
        "Choose a direct comparison angle",
        "Record a problem-first three-second hook",
        "Create a demo-first alternative",
        "Publish near the same time with unique tracking links",
        "Review clicks per thousand views",
        "Choose a candidate to retest on EPC",
        "Locate the largest funnel loss",
        "Check mobile landing page load time",
        "Align the headline with the promise",
        "Try a shorter call to action",
        "Test product button placement",
        "Audit rejected and pending orders",
        "Compare profit with the previous period",
        "Identify common traits of profitable creatives",
        "Adapt the winner to a visual comparison",
        "Answer a frequent buyer question",
        "Prepare a short clip from another angle",
        "Test another channel with a dedicated link",
        "Compare profit per production hour",
        "Review consistency before raising spend",
        "Export the monthly report and workspace backup",
        "Set a monthly goal and map next week",
      ],
    ),
  );
  const formatTips = tr(
    {
      Reel: "0–3 ثوانٍ للهوك، 3–15 للتجربة، ثم لقطة النتيجة والدعوة للنقر.",
      Pin: "غلاف رأسي بنسبة 2 إلى 3، عبارة بحث واحدة في العنوان ووصف يشرح الفائدة.",
      UGC: "ابدأ بلقطة استخدام حقيقية، وصوّر تفصيلة مقربة من غير ادعاء تجربة لم تحصل.",
      Short: "ابدأ بالنتيجة المصوّرة ثم ارجع للخطوات واختتم بسؤال.",
      Email:
        "ضع الفكرة في سطر الموضوع، واكتب موقفًا واحدًا وفقرة دليل ورابطًا واحدًا.",
      Blog: "استخدم عنوان بحث ومقدمة قصيرة وجدول مقارنة وإجابات للأسئلة المتكررة.",
      Carousel:
        "غلاف بسؤال، ثم المشكلة والخطوات والدليل والخلاصة في شرائح منفصلة.",
      Review: "اعرض ظروف الاختبار والمميزات والقيود ولمن يصلح المنتج.",
    },
    {
      Reel: "0–3s hook, 3–15s demo, then a result shot and CTA.",
      Pin: "Use a 2:3 vertical visual, one search phrase and a benefit-led description.",
      UGC: "Open with real use and a close-up. Never claim an experience you have not had.",
      Short:
        "Lead with the visual result, rewind to the process and close with a question.",
      Email:
        "Use the hook as subject, one situation, one proof paragraph and one link.",
      Blog: "Write a search title, short intro, comparison table and FAQ.",
      Carousel:
        "One question on the cover, then problem, steps, proof and conclusion.",
      Review: "Cover test conditions, strengths, limitations and buyer fit.",
    },
  );
  const weeks = tr(
    [
      "فهم الجمهور",
      "اختبار الرسائل",
      "تحسين التحويل",
      "إعادة استخدام الفائز",
      "مراجعة الشهر",
    ],
    [
      "Audience research",
      "Test messaging",
      "Improve conversion",
      "Repurpose winners",
      "Month review",
    ],
  );
  const salesGoal = p.fee ? Math.ceil((+goal + +budget) / p.fee) : null;
  const brief = [
    market,
    channel,
    face ? tr("ظهور أمام الكاميرا", "On camera") : tr("بدون ظهور", "Faceless"),
    skill ? tr("متقدم", "Experienced") : tr("مبتدئ", "Beginner"),
    tr("هدف الربح", "Profit target") + " $" + goal,
    tr("المبيعات المطلوبة", "Required sales") + " " + num(salesGoal),
  ].join(" · ");
  const funnel = ["Instagram", "TikTok", "Facebook"].includes(channel)
    ? tr("فيديو قصير ثم صفحة وسيطة ثم المنتج", "Short video → bridge → offer")
    : channel === "Email"
      ? tr("رسالة تعليمية ثم مراجعة ثم المنتج", "Email → review → offer")
      : tr("مقارنة ثم صفحة المنتج", "Comparison → offer");
  const cadence = Math.max(1, Math.floor((+hours * 7) / (skill ? 2 : 4)));
  const guidance = [
    brief,
    funnel,
    tr(
      "قطع أسبوعيًا بافتراض وقت إنتاج ثابت",
      "Weekly pieces at a fixed production time",
    ) +
      " " +
      cadence,
    face
      ? tr("اعرض التجربة بنفسك أمام الكاميرا.", "Demonstrate on camera.")
      : tr(
          "سجّل الشاشة أو صوّر المنتج مع تعليق صوتي.",
          "Use a screen recording or demo with voiceover.",
        ),
    tr(
      "راجع أسبوعيًا تكلفة البيعة وعائد النقرة وصافي الربح.",
      "Review CPA, EPC and profit weekly.",
    ),
  ].join("\n");
  const cards = Array.from({ length: plan ? 30 : count }, (_, i) => {
    let j = i % 7,
      w = Math.floor(i / 7),
      angle = angles[j],
      theme = weeks[w],
      name = plan
        ? theme + " · " + schedule[i]
        : [
            ideas[j],
            who + " — " + ideas[j],
            p.name + " | " + angle + " · " + benefit,
            angle + " — " + issue,
            p.name + " · " + ideas[j],
          ][w];
    let notes = [
      p.name,
      channel,
      who,
      issue,
      benefit,
      plan
        ? hours +
          tr(" ساعة يوميًا", " h/day") +
          " · $" +
          num(budget / 30) +
          tr(" حد يومي", " daily cap")
        : format,
      plan ? guidance + "\n" + name : formatTips[format],
      plan
        ? budget > 0
          ? tr(
              "قبل الإنفاق تأكد من سماح البرنامج بمصدر الزيارات.",
              "Check paid traffic permissions before spending.",
            )
          : tr(
              "اعتمد على التوزيع العضوي دون إنفاق إعلاني.",
              "Use organic distribution without ad spend.",
            )
        : scenes[j],
      tr(
        "راجع التفاصيل من الرابط. قد أحصل على عمولة من مشترياتك.",
        "Check the details via my link. I may earn a commission on purchases.",
      ),
    ].join("\n");
    return {
      name,
      date: day(i, start + "T12:00"),
      project: p.project,
      notes,
      product: p.id,
      angle,
      channel,
      stage: "idea",
    };
  });
  function add(items) {
    let key = plan ? "tasks" : "content",
      next = items
        .filter(
          (x) =>
            !db[key].some(
              (r) =>
                r.project === x.project &&
                r.name === x.name &&
                r.date === x.date,
            ),
        )
        .map((r) =>
          plan
            ? {
                name: p.name + " · " + r.name,
                date: r.date,
                notes: r.notes,
                project: p.project,
                id: uid(),
                priority: "normal",
                minutes: Math.max(5, Math.round(hours * 60)),
                done: false,
              }
            : { ...r, id: uid() },
        );
    if (plan)
      next = next.filter(
        (x) =>
          !db.tasks.some(
            (r) =>
              r.project === p.project && r.name === x.name && r.date === x.date,
          ),
      );
    if (!next.length) return notify(t("مضافة من قبل", "Already added"));
    let updated = { ...db, [key]: [...next, ...db[key]] };
    if (plan)
      updated.plans = [
        {
          id: uid(),
          name: p.name + " · " + channel + " · " + start,
          project: p.project,
          channel,
          audience: who,
          date: start,
          budget,
          product: p.id,
          notes:
            guidance +
            "\n" +
            cards.map((x) => x.date + " " + x.name).join("\n"),
        },
        ...db.plans,
      ];
    if (commit(updated)) go(key);
  }
  return (
    <>
      <Card
        title={
          plan
            ? t("خطة عمل لمدة 30 يوم", "30-day action plan")
            : t("مولّد أفكار وقوالب", "Creative templates")
        }
      >
        <div className="fields">
          <label>
            {t("المنتج", "Product")}
            <select value={id} onChange={(e) => pick(e.target.value)}>
              {offers.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t("المنصة", "Channel")}
            <select value={channel} onChange={(e) => set(e.target.value)}>
              {channels.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            {t("لغة المحتوى", "Language")}
            <select value={+en} onChange={(e) => lang(!!+e.target.value)}>
              <option value={0}>العربية</option>
              <option value={1}>English</option>
            </select>
          </label>
          <label>
            {t("تاريخ البدء", "Start date")}
            <input
              type="date"
              value={start}
              onChange={(e) => date(e.target.value || day())}
            />
          </label>
          {plan ? (
            <>
              <label>
                {t("ساعات يومية", "Hours per day")}
                <input
                  type="number"
                  min="1"
                  max="24"
                  value={hours}
                  onChange={(e) => time(Math.min(+e.target.value, 24))}
                />
              </label>
              <label>
                {t("الميزانية الإجمالية ($)", "Total budget ($)")}
                <input
                  type="number"
                  min="0"
                  value={budget}
                  onChange={(e) => cost(Math.max(0, +e.target.value))}
                />
              </label>
            </>
          ) : (
            <>
              <label>
                {t("الشكل", "Format")}
                <select value={format} onChange={(e) => form(e.target.value)}>
                  {[
                    "Reel",
                    "Pin",
                    "UGC",
                    "Short",
                    "Email",
                    "Blog",
                    "Carousel",
                    "Review",
                  ].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                {t("عدد الأفكار", "Ideas")}
                <select value={count} onChange={(e) => size(+e.target.value)}>
                  {[7, 14, 30].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            </>
          )}
        </div>
        {plan && (
          <>
            <div className="fields">
              <label>
                {t("السوق", "Market")}
                <input
                  value={market}
                  onChange={(e) => setMarket(e.target.value)}
                />
              </label>
              <label>
                {t("هدف الربح بالدولار", "Profit goal ($)")}
                <input
                  type="number"
                  min="0"
                  value={goal}
                  onChange={(e) => setGoal(Math.max(0, +e.target.value))}
                />
              </label>
              <select
                value={+face}
                onChange={(e) => faceSet(Boolean(+e.target.value))}
              >
                <option value="0">{t("بدون ظهور", "Faceless")}</option>
                <option value="1">
                  {t("ظهور أمام الكاميرا", "On camera")}
                </option>
              </select>
              <select value={skill} onChange={(e) => skillSet(+e.target.value)}>
                <option value="0">{t("مبتدئ", "Beginner")}</option>
                <option value="1">{t("متقدم", "Experienced")}</option>
              </select>
            </div>
            <p className="pre">{guidance}</p>
          </>
        )}
        <p>
          {t(
            "القوالب تعتمد على بيانات المنتج. عدّل الجمهور والمشكلة والميزة لتخصيص النتائج.",
            "Templates use product details. Edit audience, pain point and benefit for personalized results.",
          )}
        </p>
        <div className="row wrap">
          <button className="primary" onClick={() => view(true)}>
            <Sparkles size={16} />
            {t("إنشاء ومعاينة", "Generate preview")}
          </button>
          <button onClick={() => edit("products", p)}>
            {t("تخصيص المنتج", "Edit product")}
          </button>
          <button onClick={() => go("advisor", p.id)}>
            {t("كتابة مخصصة بالذكاء الاصطناعي", "Custom AI writing")}
          </button>
        </div>
      </Card>
      {show && (
        <Card
          title={t("المعاينة", "Preview")}
          extra={
            <div className="row">
              <button onClick={() => csv("plan", cards)}>CSV</button>
              <button onClick={() => add(cards)}>
                {t("إضافة الكل", "Add all")}
              </button>
            </div>
          }
        >
          {cards.map((c, i) => (
            <div className="row item" key={i}>
              <details className="grow">
                <summary>
                  {c.date} · {c.name}
                </summary>
                <p className="pre">{c.notes}</p>
              </details>
              <button onClick={() => copy(c.name + "\n" + c.notes, ctx)}>
                <Copy size={15} />
              </button>
              <button onClick={() => add([c])}>
                <Plus size={15} />
              </button>
            </div>
          ))}
        </Card>
      )}
      {plan && <Collection type="plans" />}
    </>
  );
}
export function Advisor() {
  const ctx = use(),
    { t, ar, filter, rows, previous, edit } = ctx;
  const [key, set] = useState(""),
    [question, ask] = useState(
      t(
        "إيه أهم 3 إجراءات لتحسين صافي الربح؟",
        "What are the top three actions to improve profit?",
      ),
    ),
    [answer, reply] = useState(""),
    [loading, busy] = useState(false),
    [product, pick] = useState(ctx.focus || "");
  let p = filter("products").find((r) => r.id === product);
  const summary = {
    current: stats(rows.filter((r) => !product || r.product === product)),
    previous: stats(previous.filter((r) => !product || r.product === product)),
    channels: group(
      rows.filter((r) => !product || r.product === product),
      "channel",
    ),
    creatives: group(
      rows.filter((r) => !product || r.product === product),
      "content",
    )
      .filter((x) => x.id)
      .slice(0, 10)
      .map((x) => ({
        name: ctx.db.content.find((c) => c.id === x.id)?.name,
        net: x.net,
        clicks: x.clicks,
        epc: x.epc,
      })),
    offer: p
      ? {
          name: p.name,
          audience: p.audience,
          problem: p.problem,
          benefit: p.benefit,
          price: p.price,
          fee: p.fee,
          description: p.notes?.slice(0, 1200),
        }
      : null,
  };
  async function run(e) {
    e.preventDefault();
    busy(true);
    reply("");
    try {
      let res = await fetch("/api/advisor", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + key.trim(),
          },
          body: JSON.stringify({ question, summary, lang: ar ? "ar" : "en" }),
        }),
        o = await res.json();
      if (!res.ok || !o.answer) throw Error();
      reply(o.answer);
    } catch {
      ctx.notify(
        t(
          "تعذر توليد الإجابة. تحقق من المفتاح والرصيد والاتصال.",
          "Generation failed. Check your key, balance and connection.",
        ),
      );
    } finally {
      busy(false);
    }
  }
  return (
    <>
      <Card title={t("استشارة مبنية على بياناتك", "Ask about your workspace")}>
        <form className="stack" onSubmit={run}>
          <select value={product} onChange={(e) => pick(e.target.value)}>
            <option value="">
              {t("بدون تفاصيل منتج", "No product details")}
            </option>
            {filter("products").map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <div className="row wrap">
            {[
              t(
                "حلل أسباب تغير الأرباح واقترح اختبارين",
                "Analyze profit changes and propose two tests",
              ),
              t(
                "اكتب 3 سكريبتات UGC للمنتج مع هوك وإفصاح",
                "Write 3 UGC scripts with hooks and disclosure",
              ),
              t(
                "حلل العرض واعتراضات الجمهور واقترح فانيل",
                "Analyze objections and propose a funnel",
              ),
            ].map((q) => (
              <button type="button" key={q} onClick={() => ask(q)}>
                {q}
              </button>
            ))}
          </div>
          <textarea
            required
            rows={4}
            maxLength={2000}
            value={question}
            onChange={(e) => ask(e.target.value)}
          />
          <details>
            <summary>
              {t("معاينة البيانات المرسلة", "Review data to send")}
            </summary>
            <pre dir="ltr">{JSON.stringify(summary, null, 2)}</pre>
          </details>
          <p>
            {t(
              "اختياري. عند الإرسال يمر السؤال والملخص عبر خادم التطبيق إلى Vercel AI Gateway ومزوّد النموذج. تُطبق تكلفة حسابك. المفتاح لا يُحفظ.",
              "Optional. Submit sends the question and summary via the app server to Vercel AI Gateway and the model provider. Your usage may be billed. The key is not saved.",
            )}
          </p>
          <input
            placeholder="Vercel AI Gateway API key"
            type="password"
            autoComplete="off"
            required
            value={key}
            onChange={(e) => set(e.target.value)}
          />
          <button className="primary" disabled={loading}>
            <Sparkles size={17} />
            {loading ? "…" : t("إرسال للمستشار", "Ask advisor")}
          </button>
        </form>
      </Card>
      {answer && (
        <Card title={t("المقترحات", "Response")}>
          <div className="pre">{answer}</div>
          <button
            onClick={() =>
              edit("content", {
                name: question.slice(0, 120),
                project: p?.project,
                product,
                notes: answer,
                stage: "script",
              })
            }
          >
            {t("تحويل لسكريبت", "Create script")}
          </button>
          <button
            onClick={() =>
              edit("tasks", {
                name: question.slice(0, 120),
                project: p?.project,
                notes: answer,
              })
            }
          >
            {t("تحويل لمهمة", "Create task")}
          </button>
          <div className="row">
            <button onClick={() => copy(answer, ctx)}>
              {t("نسخ", "Copy")}
            </button>
            <button
              onClick={() =>
                edit("assets", {
                  name: question.slice(0, 90),
                  project: p?.project,
                  product,
                  notes: answer,
                  kind: "scriptAsset",
                })
              }
            >
              {t("حفظ في المكتبة", "Save to library")}
            </button>
          </div>
        </Card>
      )}
    </>
  );
}
