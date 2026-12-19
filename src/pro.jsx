import React, { useState, useRef } from "react";
import { use, Card, Zero, Totals, num, cash, proPages } from "./ui";
import { uid, day, channels, group, stats, track } from "./model";
import {
  evaluateOffer,
  calculate,
  template,
  buildPackage,
  attribute,
  decisions,
} from "./strategy";
import { classify } from "./engine";
import { issue, drafts, secure, promptFor, parseCreative } from "./flows";
import { download, csv } from "./manage";
import {
  Grip,
  Plus,
  Minus,
  Undo2,
  ArrowUpRight,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
export function ProBar({ page }) {
  const { title, go } = use();
  return (
    <div className="probar">
      {proPages.map(([k, I], i) => (
        <button key={k} onClick={() => go(k)} aria-current={page === k}>
          <I size={22} />
          <span>{title(k)}</span>
          <small>0{i + 1}</small>
        </button>
      ))}
    </div>
  );
}
export function Pro({ page }) {
  const { focus } = use(),
    Tool = {
      intel: Intel,
      pilot: Pilot,
      canvas: Canvas,
      revenue: Revenue,
      manager: Manager,
    }[page];
  return (
    <div className="pro stack">
      <ProBar page={page} />
      <Tool key={focus} />
    </div>
  );
}
function F({ label, v, set, k, type = "text", opts, min = 0, max = 1e8 }) {
  const props = {
    name: k,
    value: v[k] ?? "",
    onChange: (e) =>
      set({
        ...v,
        [k]:
          type === "number" && e.target.value !== ""
            ? Math.max(min, Math.min(max, +e.target.value))
            : e.target.value,
      }),
  };
  return (
    <label>
      {label}
      {opts ? (
        <select {...props}>
          {opts.map((x) =>
            Array.isArray(x) ? (
              <option key={x[0]} value={x[0]}>
                {x[1]}
              </option>
            ) : (
              <option key={x}>{x}</option>
            ),
          )}
        </select>
      ) : type === "area" ? (
        <textarea {...props} />
      ) : (
        <input
          {...props}
          type={type}
          step="any"
          {...(type === "number" ? { min, max } : {})}
        />
      )}
    </label>
  );
}
const fields = (v, set) => (k, label, type, opts, max, min) => (
  <F {...{ v, set, k, label, type, opts, max, min }} />
);
export function AI({ data, question, done, creative = false }) {
  const { t, ar } = use(),
    [key, K] = useState(""),
    [q, Q] = useState(question),
    [msg, M] = useState(""),
    [busy, B] = useState(false);
  async function ask() {
    B(true);
    M("");
    try {
      const r = await fetch("/api/advisor", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key.trim(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          lang: ar ? "ar" : "en",
          question: q,
          summary: data,
          creative,
        }),
      });
      const d = await r.json();
      if (!r.ok || !d.answer) throw Error();
      done(d.answer);
      K("");
      M(t("تم التحديث", "Updated"));
    } catch {
      M(
        t(
          "تعذّر التحليل. راجع المفتاح وحجم المدخلات ثم أعد المحاولة.",
          "Check the key, inputs or model response.",
        ),
      );
    } finally {
      B(false);
    }
  }
  return (
    <details className="proai">
      <summary>
        <Sparkles size={16} />{" "}
        {t("تحليل بالذكاء الاصطناعي · اختياري", "Optional AI analysis")}
      </summary>
      <div className="stack">
        <small>
          {t(
            "الوضع الأساسي يستخدم قواعد محلية. عند الطلب تُرسل بيانات التحليل إلى Vercel AI Gateway وقد تُحتسب تكلفة. المفتاح لا يُحفظ.",
            "Default mode uses local rules. Sending analysis data to Vercel AI Gateway may incur charges. Key is not saved.",
          )}
        </small>
        <textarea
          value={q}
          onChange={(e) => Q(e.target.value)}
          maxLength={2000}
        />
        <input
          type="password"
          placeholder="Vercel AI Gateway key"
          autoComplete="off"
          value={key}
          onChange={(e) => K(e.target.value)}
        />
        <button disabled={!q.trim() || !key.trim() || busy} onClick={ask}>
          {busy ? "…" : t("إرسال للتحليل", "Analyze")}
        </button>
        {msg}
      </div>
    </details>
  );
}
function Product({ value, onChange, add }) {
  const { filter, t } = use();
  return (
    <select
      aria-label="Product"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {add && <option value="">{t("＋ منتج جديد", "＋ New product")}</option>}
      {filter("products").map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </select>
  );
}
function Intel() {
  const { t, db, filter, focus, rows, go, commit, notify, days } = use(),
    products = filter("products");
  const fresh = () => ({
    name: "",
    project: filter("projects")[0]?.id || "",
    network: "",
    status: "active",
    demand: 3,
    competition: 3,
    fee: 0,
    cvr: 2,
    refund: 0,
    cpc: 0,
    cookie: 0,
  });
  const [p, P] = useState(() => ({
      ...fresh(),
      ...(focus === "new"
        ? {}
        : products.find((x) => x.id === focus) || products[0]),
    })),
    [busy, B] = useState(false);
  const f = fields(p, (x) =>
      P({
        ...x,
        ai: "",
        ...(x.url !== p.url ? { excerpt: "", sourcePrice: "" } : {}),
      }),
    ),
    res = evaluateOffer(
      p,
      attribute(db, rows).rows.filter((r) => r.product === p.id),
    ),
    { limit, s, parts, decision, score, range } = res;
  const cat = classify([p.name, p.notes, p.excerpt].join(" ")),
    signal = (p.excerpt || "") + " " + (p.notes || "");
  const notes = [
    [
      t("ضمان أو إرجاع", "Guarantee or returns"),
      /refund|guarantee|returns|ضمان|استرجاع/i,
    ],
    [
      t("مراجعات العملاء", "Customer reviews"),
      /reviews|ratings|testimonial|تقييم|آراء/i,
    ],
    [t("ضغط زمني", "Urgency"), /today only|limited time|ينتهي|لفترة محدودة/i],
    [
      t("تجربة أو عرض عملي", "Demo or trial"),
      /demo|free trial|تجربة|شرح عملي/i,
    ],
  ].map(([a, re]) => [a, signal.match(re)?.[0]]);
  const verdict = {
    missing: t("أكمل بيانات العرض", "Complete offer details"),
    risk: t("راجع المخاطر قبل الإنفاق", "Review risks first"),
    grow: t("اختبر التوسع تدريجيًا", "Test a gradual increase"),
    test: t("ابدأ بتجربة محدودة", "Run a small test"),
  }[decision];
  const bars = [
    t("اكتمال العرض", "Offer details"),
    t("الطلب", "Demand"),
    t("سهولة المنافسة", "Competition headroom"),
    t("هامش النقرة", "Click margin"),
    t("مدة التتبع", "Tracking window"),
  ];
  const strategy = [
    t("الجمهور المقترح", "Suggested audience") +
      " · " +
      (p.audience || t(...cat[1])),
    t("الدافع", "Motivation") + " · " + (p.problem || t(...cat[2])),
    t(
      "اعتراض السعر · هل الميزة تستحق الفرق؟ ",
      "Price objection · Is it worth the difference? ",
    ) + t(...cat[3]),
    t("زاوية محتوى عضوي", "Organic angle") +
      " · " +
      cat[4] +
      " · " +
      (p.benefit || p.name) +
      " — " +
      t("لمن يناسب ولمن لا يناسب؟", "Who should skip it?"),
    limit > p.cpc && +p.cpc
      ? t(
          "إعلان تجريبي · اختبر إثبات الميزة مقابل الاعتراض على السعر",
          "Paid test · Show proof versus a price objection",
        )
      : t(
          "ابدأ عضويًا وراجع تكلفة النقرة قبل الإعلان",
          "Start organic and check CPC before advertising",
        ),
    p.evidence ||
      t(
        "نقطة ضعف · أضف دليلًا على الميزة قبل النشر",
        "Missing evidence for the main claim",
      ),
  ];
  async function read() {
    B(true);
    try {
      const r = await fetch("/api/offer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: p.url }),
        }),
        d = await r.json();
      if (!r.ok || !(d.name || d.notes || d.excerpt)) throw Error();
      if (
        p.id &&
        d.name &&
        d.name !== p.name &&
        !confirm(
          t(
            "العنوان المستخرج مختلف. تحديث وصف وسعر المنتج الحالي؟ ",
            "Different page title. Update the selected offer description and price? ",
          ) + d.name,
        )
      )
        return;
      P({
        ...p,
        name: p.id ? p.name : d.name || p.name,
        notes: d.notes || p.notes,
        excerpt: d.excerpt || "",
        price: d.currency === "USD" && +d.price ? +d.price : p.price,
        sourcePrice: [d.price, d.currency].join(" "),
        ai: "",
      });
    } catch {
      notify(
        t(
          "تعذّر قراءة الصفحة. الصق نص العرض يدويًا.",
          "Page unavailable. Paste copy manually.",
        ),
      );
    } finally {
      B(false);
    }
  }
  function save(next) {
    const project = p.project || uid(),
      product = { ...p, id: p.id || uid(), project };
    if (
      commit({
        ...db,
        projects: p.project
          ? db.projects
          : [
              {
                id: project,
                name: p.name,
                status: "active",
                channel: cat[4],
                goal: 0,
                market: p.market || "",
              },
            ],
        products: [product, ...db.products.filter((x) => x.id !== product.id)],
      })
    ) {
      P(product);
      if (next) go("pilot", product.id);
    }
  }
  const report = [
    p.name,
    p.url,
    verdict,
    score + "/100",
    ...bars.map((b, i) => b + " " + parts[i]),
    "EPC limit " + cash(limit),
    "CVR " + p.cvr + "%",
    "CPC " + cash(p.cpc),
    ...strategy,
    ...notes.map((x) => x[0] + " · " + (x[1] || "—")),
    ...res.scenarios.map((x) => x.rate + "% → " + cash(x.net)),
    p.ai,
  ].join("\n");
  return (
    <div className="prosplit">
      <Card title={t("ملف العرض", "Offer brief")}>
        <fieldset disabled={busy} className="stack">
          <div className="row">
            <Product
              add
              value={p.id || ""}
              onChange={(id) =>
                P({ ...fresh(), ...products.find((x) => x.id === id) })
              }
            />
            <button onClick={() => P(fresh())}>{t("جديد", "New")}</button>
          </div>
          {!p.id &&
            filter("projects").length > 0 &&
            f(
              "project",
              t("المشروع", "Project"),
              "",
              filter("projects").map((x) => [x.id, x.name]),
            )}
          {f(
            "url",
            t("صفحة البيع العامة · HTTPS", "Public sales URL · HTTPS"),
            "url",
          )}
          <button disabled={!secure(p.url)} onClick={read}>
            {busy ? "…" : t("قراءة نص الصفحة", "Read page copy")}
          </button>
          {f("name", t("اسم المنتج", "Product"))}
          {f("notes", t("وصف العرض", "Offer description"), "area")}
          {(p.excerpt || p.sourcePrice) && (
            <details>
              <summary>
                {t("النص المستخرج", "Extracted copy")} {p.sourcePrice}
              </summary>
              {p.excerpt}
            </details>
          )}
          <button
            onClick={() =>
              P({
                ...p,
                audience: p.audience || t(...cat[1]),
                problem: p.problem || t(...cat[2]),
              })
            }
          >
            {t("اقتراح جمهور ومشكلة", "Suggest audience & pain point")}
          </button>
          {f("audience", t("الجمهور", "Audience"))}
          {f("problem", t("المشكلة", "Pain point"))}
          {f("benefit", t("الميزة الأساسية", "Main benefit"))}
          {f("evidence", t("دليل الميزة", "Evidence"))}
          <div className="fields">
            {f("network", t("الشبكة", "Network"))}
            {f("price", t("السعر $", "Price $"), "number")}
            {f("fee", t("العمولة $", "Commission $"), "number")}
            {f("cookie", t("التتبع بالأيام", "Cookie days"), "number")}
            {f("cvr", "CVR %", "number", null, 100)}
            {f("refund", t("استرداد %", "Refund %"), "number", null, 100)}
            {f("cpc", "CPC $", "number")}
            {f("demand", t("الطلب من ٥", "Demand /5"), "", [1, 2, 3, 4, 5])}
            {f(
              "competition",
              t("المنافسة من ٥", "Competition /5"),
              "",
              [1, 2, 3, 4, 5],
            )}
          </div>
          <small>
            {t(
              "التقديرات قابلة للتعديل. حفظ أول منتج ينشئ مشروعًا عند الحاجة.",
              "Estimates are editable. First save creates a project if needed.",
            )}
          </small>
          <div className="row wrap">
            {[false, true].map((n) => (
              <button
                key={String(n)}
                className={n ? "primary" : ""}
                disabled={!p.name.trim() || (!!p.url && !secure(p.url))}
                onClick={() => save(n)}
              >
                {n ? t("حفظ وتجهيز حملة", "Save & plan") : t("حفظ", "Save")}
              </button>
            ))}
          </div>
        </fieldset>
      </Card>
      <div className="stack">
        <Card
          cls="prohero"
          title={verdict}
          extra={
            <button onClick={() => download("offer.txt", report, "text/plain")}>
              ↓ TXT
            </button>
          }
        >
          <div className="row wrap">
            <div className="proring" style={{ "--pct": score + "%" }}>
              <strong>
                {score}
                <small dir="ltr">/100</small>
              </strong>
            </div>
            <div className="grow">
              {bars.map((b, i) => (
                <div key={b} className="prometer">
                  <div className="row spread">
                    {b}
                    <b dir="ltr">
                      {parts[i]} / {[30, 20, 15, 25, 10][i]}
                    </b>
                  </div>
                  <progress value={parts[i]} max={[30, 20, 15, 25, 10][i]} />
                </div>
              ))}
            </div>
          </div>
          <small>
            {t(
              "مؤشر تقديري يعتمد على مدخلاتك. بدون تكلفة نقرة يأخذ الهامش ١٢ نقطة عند وجود عائد متوقع.",
              "Heuristic based on inputs. Unknown CPC gives 12 margin points when payout is positive.",
            )}
          </small>
        </Card>
        <Card
          title={t(
            "اختبار الربحية لكل ألف نقرة",
            "Profit test per 1,000 clicks",
          )}
        >
          <div className="row spread">
            {t("أقصى تكلفة نقرة للتعادل", "Break-even CPC")}
            <b>{cash(limit)}</b>
          </div>
          {res.scenarios.map((x, i) => (
            <div className="proline" key={i}>
              CVR {num(x.rate)}%{" "}
              <b className={x.net < 0 ? "minus" : "plus"}>{cash(x.net)}</b>
            </div>
          ))}
          <small>
            {t("نتائج مسجلة خلال", "Logged results over")} {days}d ·{" "}
            {res.enough
              ? t("عينة أولية", "Initial sample")
              : t("بيانات محدودة", "Limited data")}{" "}
            {range &&
              " · CVR 95% " + range.map((n) => num(n) + "%").join(" – ")}
          </small>
          <Totals data={s} keys="clicks sales net" />
        </Card>
        <Card
          title={t("إشارات الإقناع والاعتراضات", "Persuasion & objections")}
        >
          {notes.map(([a, b]) => (
            <div key={a} className="proline">
              {a}
              <b>{b || "—"}</b>
            </div>
          ))}
          <small>
            {t(
              "مطابقة كلمات فقط. راجع الادعاءات مع المصدر.",
              "Keyword matches only. Verify claims.",
            )}
          </small>
          {strategy.map((x, i) => (
            <div className="protip" key={i}>
              {x}
            </div>
          ))}
          <AI
            data={{
              name: p.name,
              fee: p.fee,
              copy: signal.slice(0, 5600),
              strategy,
              limit,
              s,
            }}
            question={t(
              "حلّل الدوافع والاعتراضات والمخاطر والأدلة واقترح ٣ زوايا ومنصات واختبارًا لكل منها",
              "Assess evidence, motivations and risks. Give three angles, platforms and tests.",
            )}
            done={(ai) => P({ ...p, ai })}
          />
          {p.ai && <div className="pre">{p.ai}</div>}
        </Card>
        <Card title={t("مقارنة بالعروض المحفوظة", "Compare saved offers")}>
          {products
            .filter((x) => x.id !== p.id)
            .map((x) => (
              <div className="proline" key={x.id}>
                {x.name}
                <b>EPC ≈ {cash(evaluateOffer(x, []).limit)}</b>
              </div>
            ))}
          <small>
            {t(
              "حسب التحويل والعمولة المقدّرين لكل عرض",
              "Based on each offer’s estimated conversion & payout",
            )}
          </small>
        </Card>
      </div>
    </div>
  );
}
import { pack } from "./landing";
function Start() {
  const { t, go } = use();
  return (
    <Zero
      action={
        <button className="primary" onClick={() => go("intel")}>
          {t("أضف أول منتج", "Add first product")}
        </button>
      }
    />
  );
}
function Pilot() {
  const { t, ar, db, filter, focus, go, commit, notify } = use(),
    ps = filter("products");
  function init(p) {
    if (!p) return {};
    const cat = classify(p.name),
      project = db.projects.find((x) => x.id === p.project);
    return {
      ...p,
      refund: +p.refund || 0,
      fee: +p.fee || 0,
      cvr: +p.cvr || 0,
      channel: project.channel || cat[4],
      market: project.market || "US",
      audience: p.audience || t(...cat[1]),
      problem: p.problem || t(...cat[2]),
      benefit: p.benefit || "",
      url:
        db.links.find(
          (x) =>
            x.product === p.id && !x.run && (!x.expiry || x.expiry >= day(1)),
        )?.url || "",
      goal: 500,
      budget: 0,
      visits: 1000,
      count: 3,
      gap: 2,
      start: day(1),
      time: "18:00",
      param: "",
      utm: false,
      kind: "bridge",
      minutes: 45,
    };
  }
  const [v, V] = useState(() => init(ps.find((p) => p.id === focus) || ps[0])),
    [posts, A] = useState([]),
    [strategy, S] = useState(""),
    [saved, D] = useState(null),
    [busy, B] = useState(false);
  if (!ps.length) return <Start />;
  if (saved && db.plans.some((p) => p.id === saved.run.plans[0].id))
    return (
      <Card
        cls="prohero"
        title={t("الحملة جاهزة للمراجعة", "Campaign ready for review")}
      >
        <CheckCircle2 color="var(--green)" />
        {saved.run.plans[0].name}
        <div className="row wrap">
          {[
            ["queue", saved.run.plans[0].id],
            ["canvas", saved.canvas.id],
            ["tasks", ""],
            ["revenue", ""],
          ].map(([k, id]) => (
            <button key={k} onClick={() => go(k, id)}>
              {buttonTitle(k, t)}
            </button>
          ))}
        </div>
        {saved.landings.map((a, i) => (
          <div key={a.id} className="proline">
            {a.name}
            <button onClick={() => go("pages", a.id)}>
              {t("مراجعة الصفحة", "Review page")}
            </button>
          </div>
        ))}
        <small>
          {t(
            "لم يتم النشر. روابط الصفحات نسخ ثابتة، أعد إنشاء رابط المشاركة بعد تعديل التصميم.",
            "Nothing posted. Page links are snapshots. Regenerate after design edits.",
          )}
        </small>
        <button
          onClick={() => {
            D(null);
            A([]);
          }}
        >
          {t("تخطيط حملة أخرى", "Plan another")}
        </button>
      </Card>
    );
  const f = fields(v, V),
    g = template(v.kind, v, ar, +v.visits, +v.budget, v.channel);
  g.fee = v.fee * (1 - v.refund / 100);
  const est = calculate(g),
    goal = g.fee ? Math.ceil((+v.goal + +v.budget) / g.fee) : null,
    required = est.sales ? Math.ceil((goal * v.visits) / est.sales) : null;
  const error = issue(v),
    valid =
      !error &&
      v.budget !== "" &&
      v.goal !== "" &&
      v.market.trim() &&
      g.fee > 0 &&
      v.cvr > 0 &&
      v.visits > 0 &&
      v.minutes > 0 &&
      v.start >= day();
  function plan() {
    S(
      [
        v.market,
        v.channel,
        v.budget
          ? t("اختبار مدفوع بحد لكل منشور ", "Paid cap per post ") +
            cash(v.budget / v.count)
          : t("وصول عضوي", "Organic reach"),
        v.kind === "bridge"
          ? t("محتوى ← صفحة تمهيدية ← عرض", "Post → bridge → offer")
          : t("منشور ← عرض مباشر", "Post → direct offer"),
        v.minutes < 30
          ? t(
              "ركّز على منشور قصير وقس النقرات",
              "Prioritize a short post & clicks",
            )
          : t(
              "جهّز مقارنة عملية واختبر اعتراضًا واحدًا في كل منشور",
              "Create a demo and test one objection per post",
            ),
        t(
          "راجع النقرات وصافي العمولة بعد آخر منشور بيومين",
          "Review clicks & net two days after last post",
        ),
      ].join(" · "),
    );
    A(drafts(v, ar));
  }
  async function approve() {
    B(true);
    try {
      const pkg = buildPackage(db, { ...v, strategy }, posts, ar);
      for (const [i, a] of pkg.landings.entries()) {
        const url =
          location.origin + "/p.html#" + (await pack(JSON.parse(a.design)));
        Object.assign(pkg.run.content[i], {
          bridgeUrl: url,
          bridgeTarget: track(pkg.run.links[i]),
          bridgeDesign: a.design,
        });
        pkg.run.tasks[i + 1].notes =
          v.channel + " · " + posts[i].time + "\n" + url;
      }
      if (commit(pkg.result)) D(pkg);
    } catch (e) {
      notify(
        e.message === "overlap"
          ? t(
              "موعد محجوز للمنتج على القناة. غيّر البداية أو التوقيت.",
              "Schedule collision. Change the start or time.",
            )
          : t(
              "راجع رابط العمولة وتفاصيل الصفحة.",
              "Check offer URL and page details.",
            ),
      );
    } finally {
      B(false);
    }
  }
  return (
    <div className="prosplit">
      <Card title={t("إعداد الحملة", "Campaign brief")}>
        <fieldset className="stack" disabled={!!posts.length}>
          <Product
            value={v.id}
            onChange={(id) => V(init(ps.find((p) => p.id === id)))}
          />
          <div className="fields">
            {f("market", t("الدولة", "Country"))}
            {f("channel", t("القناة", "Channel"), "", channels)}
          </div>
          {f("audience", t("الجمهور", "Audience"))}
          {f("problem", t("المشكلة", "Problem"))}
          {f("benefit", t("الميزة", "Benefit"))}
          {f("url", t("رابط العمولة · HTTPS", "Affiliate link · HTTPS"), "url")}
          <div className="fields">
            {f("param", "Sub ID", "", [
              ["", t("بدون تعديل", "None")],
              "tid",
              "subid",
              "subId1",
              "clickref",
              "aff_sub",
            ])}
            {f("kind", t("المسار", "Path"), "", [
              ["bridge", t("صفحة تمهيدية", "Bridge")],
              ["direct", t("مباشر", "Direct")],
            ])}
          </div>
          <small>
            {t(
              "اختر معرّفًا تدعمه الشبكة فقط. بدونه تحتاج مطابقة يدوية للعمولة.",
              "Use only a supported Sub ID. Without it match commissions manually.",
            )}
          </small>
          <div className="fields">
            {f("budget", t("الميزانية $", "Budget $"), "number")}
            {f("goal", t("هدف الصافي $", "Net goal $"), "number")}
            {f("visits", t("زيارات متوقعة", "Expected visits"), "number")}
            {f("minutes", t("دقائق يوميًا", "Daily minutes"), "number")}
            {f("fee", t("عمولة $", "Payout $"), "number")}
            {f("cvr", "CVR %", "number", null, 100)}
            {f("count", t("منشورات", "Posts"), "", [1, 3, 5, 7])}
            {f("gap", t("كل كام يوم", "Every N days"), "", [1, 2, 3, 5, 7])}
            {f("start", t("البداية", "Start"), "date")}
            {f("time", t("الساعة", "Time"), "time")}
          </div>
          {!valid && (
            <small>
              {error === "overwrite"
                ? t(
                    "الرابط يحتوي معرّفًا بالفعل",
                    "Tracking parameter already present",
                  )
                : t(
                    "أكمل الحقول وتأكد من الرابط والتاريخ والعائد.",
                    "Check fields, URL, schedule and payout.",
                  )}
            </small>
          )}
          <button className="primary" disabled={!valid} onClick={plan}>
            {t("تجهيز الحملة", "Generate campaign")}
          </button>
        </fieldset>
        {!!posts.length && (
          <button disabled={busy} onClick={() => A([])}>
            {t("تعديل وإعادة التوليد", "Edit & reset drafts")}
          </button>
        )}
      </Card>
      <div className="stack">
        <Card cls="prohero" title={t("جدوى الخطة · تقديري", "Forecast")}>
          <div className="pronumbers">
            {[
              [t("صافي الربح", "Net"), cash(est.net)],
              [t("مبيعات مطلوبة", "Orders needed"), goal ?? "—"],
              [t("زيارات مطلوبة", "Visits needed"), required ?? "—"],
            ].map(([a, b]) => (
              <div key={a}>
                <small>{a}</small>
                <strong dir="ltr">{b}</strong>
              </div>
            ))}
          </div>
          <small>
            {t("المرور للعرض", "Pass-through")} {v.kind === "bridge" ? 45 : 100}
            % · {t("استرداد", "Refunds")} {v.refund}% ·{" "}
            {t("مبيعات متوقعة", "Expected orders")} {num(est.sales)}
          </small>
          {est.net < v.goal && (
            <div className="protip">
              {t("الخطة أقل من الهدف بمقدار ", "Goal gap ")}
              {cash(v.goal - est.net)}
            </div>
          )}
        </Card>
        {!!posts.length && (
          <Card title={t("مراجعة قبل الاعتماد", "Review before saving")}>
            <textarea value={strategy} onChange={(e) => S(e.target.value)} />
            <AI
              creative
              data={{
                ...JSON.parse(promptFor(v, ar)),
                market: v.market,
                strategy,
              }}
              question={t(
                "أعد كتابة المنشورات للسوق المحدد وفق المهمة",
                "Rewrite posts for this market per task",
              )}
              done={(answer) => A(parseCreative(answer, posts))}
            />
            {posts.map((post, i) => {
              const field = fields(post, (x) =>
                A(posts.map((y, j) => (j === i ? x : y))),
              );
              return (
                <details className="propost" key={i} open={i === 0}>
                  <summary>
                    {post.date} · {post.time} · {post.angle}
                  </summary>
                  {field("hook", t("الافتتاحية", "Hook"))}
                  {field("body", t("المحتوى", "Body"), "area")}
                  {field("cta", t("الدعوة للفعل", "CTA"))}
                </details>
              );
            })}
            <small>
              {t(
                "سيُضاف الإفصاح تلقائيًا. الاعتماد يحفظ المحتوى والروابط والمهام والفانيل محليًا بدون نشر.",
                "Disclosure included. Save posts, links, tasks and funnel locally without posting.",
              )}
            </small>
            <button
              className="primary"
              disabled={
                busy ||
                posts.some(
                  (x) => !x.hook.trim() || !x.body.trim() || !x.cta.trim(),
                )
              }
              onClick={approve}
            >
              {t("اعتماد وحفظ الحملة", "Approve & save")}
            </button>
          </Card>
        )}
      </div>
    </div>
  );
}
function buttonTitle(k, t) {
  return {
    queue: t("قائمة النشر", "Publishing queue"),
    canvas: t("الفانيل", "Funnel"),
    tasks: t("المهام", "Tasks"),
    revenue: t("العمولات", "Revenue"),
  }[k];
}

function Canvas() {
  const { t, filter, focus } = use(),
    ps = filter("products"),
    assets = filter("assets").filter((a) => a.builder === "canvas");
  const [id, I] = useState(assets.find((a) => a.id === focus)?.id || ""),
    [pid, P] = useState(ps.find((x) => x.id === focus)?.id || ps[0]?.id),
    asset = assets.find((x) => x.id === id);
  if (!ps.length) return <Start />;
  const p = ps.find((x) => x.id === (asset?.product || pid)) || ps[0];
  return (
    <>
      <div className="row wrap">
        <select
          aria-label="Design"
          value={id}
          onChange={(e) => I(e.target.value)}
        >
          <option value="">{t("رسم جديد", "New diagram")}</option>
          {assets.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
        {!asset && <Product value={pid} onChange={P} />}
      </div>
      <Board key={id + p.id} {...{ p, asset, I }} />
    </>
  );
}
function Board({ p, asset, I }) {
  const { t, ar, db, commit, go, notify } = use();
  const [g, G] = useState(() => {
      if (asset)
        try {
          const data = JSON.parse(asset.design);
          if (!calculate(data).error) return data;
        } catch {}
      return template("split", p, ar);
    }),
    [selected, N] = useState(""),
    [z, Z] = useState(0.8),
    [stack, H] = useState([]),
    drag = useRef(null),
    box = useRef(null);
  const n = g.nodes.find((x) => x.id === selected) || g.nodes[0],
    s = calculate(g),
    width = Math.max(820, ...g.nodes.map((x) => x.x + 230)),
    height = Math.max(400, ...g.nodes.map((x) => x.y + 150));
  function push(next) {
    const err = calculate(next).error;
    if (err)
      return notify(
        err === "rate"
          ? t("إجمالي التوزيع يتجاوز ١٠٠٪", "Split exceeds 100%")
          : t(
              "راجع اتجاه الربط وتجنب التكرار والدورات",
              "Avoid loops or duplicate links",
            ),
      );
    H((a) => [...a.slice(-39), g]);
    G(next);
  }
  function update(node) {
    return { ...g, nodes: g.nodes.map((x) => (x.id === node.id ? node : x)) };
  }
  function add(type, label) {
    const node = {
      type,
      name: label,
      id: uid(),
      x: Math.min(4000, n.x + 245),
      y: n.y,
      actual: "",
    };
    while (
      g.nodes.some(
        (x) => Math.abs(x.x - node.x) < 200 && Math.abs(x.y - node.y) < 112,
      )
    )
      node.y += 138;
    const used = g.edges
      .filter((e) => e.from === n.id)
      .reduce((a, e) => a + e.rate, 0);
    push({
      ...g,
      nodes: [...g.nodes, node],
      edges:
        n.type === "sale"
          ? g.edges
          : [
              ...g.edges,
              {
                from: n.id,
                to: node.id,
                rate: Math.max(0, 100 - used),
                id: uid(),
              },
            ],
    });
    N(node.id);
  }
  function save(copy) {
    const item = {
      ...asset,
      id: copy ? uid() : asset?.id || uid(),
      name: g.name,
      project: p.project,
      product: p.id,
      builder: "canvas",
      kind: "file",
      design: JSON.stringify(g),
    };
    if (
      commit({
        ...db,
        assets: [item, ...db.assets.filter((x) => x.id !== item.id)],
      })
    )
      I(item.id);
  }
  const f = fields(g, push),
    field = fields(n, (x) => push(update(x)));
  const types = {
    source: t("المصدر", "Source"),
    page: t("صفحة", "Page"),
    quiz: t("اختبار", "Quiz"),
    offer: t("عرض", "Offer"),
    sale: t("بيع", "Sale"),
  };
  return (
    <>
      <Card
        title={t("محاكاة المسار", "Path simulation")}
        extra={
          <button
            className="primary"
            disabled={
              g.nodes.some((x) => !x.name.trim()) ||
              !g.name.trim() ||
              !!s.unlinked ||
              !s.complete
            }
            onClick={() => save(false)}
          >
            {t("حفظ الفانيل", "Save funnel")}
          </button>
        }
      >
        <div className="toolfields">
          {f("name", t("اسم التصميم", "Design name"))}
          {f("visits", t("الزيارات", "Visits"), "number")}
          {f("cost", t("التكلفة $", "Cost $"), "number")}
          {f("fee", t("صافي العمولة $", "Net fee $"), "number")}
        </div>
        <div className="row wrap">
          {[
            ["direct", t("مباشر", "Direct")],
            ["bridge", t("تمهيدي", "Bridge")],
            ["quiz", t("اختبار", "Quiz")],
            ["split", "A/B"],
          ].map(([k, label]) => (
            <button
              key={k}
              className={g.kind === k ? "primary" : ""}
              onClick={() =>
                push({
                  ...template(k, p, ar, g.visits, g.cost),
                  name: g.name,
                  fee: g.fee,
                })
              }
            >
              {label}
            </button>
          ))}
          <button
            title="Undo"
            disabled={!stack.length}
            onClick={() => {
              G(stack.at(-1));
              H(stack.slice(0, -1));
            }}
          >
            <Undo2 size={15} />
          </button>
          <button title="Zoom out" onClick={() => Z(Math.max(0.25, z - 0.1))}>
            <Minus size={15} />
          </button>
          {Math.round(100 * z)}%
          <button title="Zoom in" onClick={() => Z(Math.min(1.6, z + 0.1))}>
            <Plus size={15} />
          </button>
          <button
            onClick={() =>
              Z(Math.min(1, box.current.clientWidth / width, 400 / height))
            }
          >
            {t("احتواء", "Fit")}
          </button>
          {asset && (
            <button
              disabled={!!s.unlinked || !s.complete || !g.name.trim()}
              onClick={() => save(true)}
            >
              {t("حفظ نسخة", "Save copy")}
            </button>
          )}
        </div>
        <div className="proboard" ref={box} dir="ltr">
          <div style={{ width: width * z, height: height * z }}>
            <div
              style={{
                width,
                height,
                transform: "scale(" + z + ")",
                transformOrigin: "0 0",
                position: "relative",
              }}
            >
              <svg width={width} height={height}>
                <defs>
                  <marker
                    id="point"
                    markerWidth="7"
                    markerHeight="7"
                    refX="6"
                    refY="3"
                    orient="auto"
                  >
                    <path d="M0 0L6 3L0 6Z" fill="var(--accent)" />
                  </marker>
                </defs>
                {g.edges.map((e) => {
                  const a = g.nodes.find((x) => x.id === e.from),
                    b = g.nodes.find((x) => x.id === e.to),
                    x = a.x + 190,
                    y = a.y + 52,
                    w = b.x,
                    h = b.y + 52;
                  return (
                    <g key={e.id}>
                      <path
                        d={["M", x, y, "C", x + 50, y, w - 50, h, w, h].join(
                          " ",
                        )}
                        fill="none"
                        stroke={a === n ? "var(--accent)" : "var(--sub)"}
                        strokeWidth="2.2"
                        markerEnd="url(#point)"
                      />
                      <text
                        x={(x + w) / 2}
                        y={(y + h) / 2 - 7}
                        textAnchor="middle"
                        fontSize="14"
                        fill="var(--text)"
                        paintOrder="stroke"
                        stroke="var(--bg)"
                        strokeWidth="5"
                      >
                        {e.rate}%
                      </text>
                    </g>
                  );
                })}
              </svg>
              {g.nodes.map((x) => (
                <button
                  key={x.id}
                  className={"pronode " + (n === x ? "picked" : "")}
                  style={{ top: x.y, left: x.x }}
                  dir={ar ? "rtl" : "ltr"}
                  onClick={() => N(x.id)}
                  onPointerDown={(e) => {
                    N(x.id);
                    drag.current = { x: e.clientX, y: e.clientY, node: x, g };
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    const d = drag.current;
                    if (!d || d.node.id !== x.id) return;
                    G(
                      update({
                        ...x,
                        x: Math.min(
                          5000,
                          Math.max(0, d.node.x + (e.clientX - d.x) / z),
                        ),
                        y: Math.min(
                          5000,
                          Math.max(0, d.node.y + (e.clientY - d.y) / z),
                        ),
                      }),
                    );
                  }}
                  onLostPointerCapture={() => {
                    const d = drag.current;
                    if (d && d.g !== g) H((a) => [...a.slice(-39), d.g]);
                    drag.current = null;
                  }}
                >
                  <small>
                    <Grip size={14} /> {types[x.type]}
                  </small>
                  <b>{x.name}</b>
                  <strong>
                    {num(s.counts.get(x.id) || 0)}{" "}
                    {x.actual !== "" && " / " + x.actual}
                  </strong>
                </button>
              ))}
            </div>
          </div>
        </div>
        <small>
          {t(
            "اسحب المراحل لتغيير مكانها. الرقم الأول تقديري والثاني فعلي يدوي للمقارنة. اختر مرحلة لتعديلها.",
            "Drag stages. Forecast / manual actual. Select a stage to edit.",
          )}
        </small>
        {(s.unlinked > 0 || !s.complete) && (
          <div className="protip">
            {t(
              "وصّل المراحل المنفصلة وأضف مسارًا للبيع قبل الحفظ",
              "Connect all stages and a sale before saving",
            )}
          </div>
        )}
      </Card>
      <div className="two equal">
        <Card title={types[n.type]}>
          <div className="fields">
            {field("name", t("المرحلة", "Stage"))}
            {field("actual", t("عدد فعلي", "Actual"), "number")}
          </div>
          {g.edges
            .filter((e) => e.from === n.id)
            .map((e) => (
              <div key={e.id} className="row">
                {fields(e, (x) =>
                  push({ ...g, edges: g.edges.map((l) => (l === e ? x : l)) }),
                )(
                  "rate",
                  g.nodes.find((x) => x.id === e.to).name + " %",
                  "number",
                  null,
                  100,
                )}
                <button
                  onClick={() =>
                    push({ ...g, edges: g.edges.filter((l) => l !== e) })
                  }
                >
                  {t("فصل", "Detach")}
                </button>
              </div>
            ))}
          {n.type !== "sale" && (
            <select
              aria-label="Connect"
              value=""
              onChange={(e) =>
                push({
                  ...g,
                  edges: [
                    ...g.edges,
                    { from: n.id, to: e.target.value, rate: 0, id: uid() },
                  ],
                })
              }
            >
              <option value="" disabled>
                {t("ربط بمرحلة بنسبة ابتدائية ٠٪", "Connect at initial 0%")}
              </option>
              {g.nodes
                .filter((x) => x !== n && x.type !== "source")
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
            </select>
          )}
          <div className="row wrap">
            {Object.entries(types)
              .slice(1)
              .map(([k, a]) => (
                <button key={k} onClick={() => add(k, a)}>
                  ＋ {a}
                </button>
              ))}
            {n.type !== "source" && (
              <button
                onClick={() =>
                  push({
                    ...g,
                    nodes: g.nodes.filter((x) => x !== n),
                    edges: g.edges.filter(
                      (e) => e.from !== n.id && e.to !== n.id,
                    ),
                  })
                }
              >
                {t("حذف المرحلة", "Delete stage")}
              </button>
            )}
            {n.page && (
              <button onClick={() => go("pages", n.page)}>
                {t("فتح الصفحة", "Open page")}
              </button>
            )}
          </div>
        </Card>
        <Card title={t("النتيجة المتوقعة", "Estimated outcome")} cls="prohero">
          <div className="pronumbers">
            <div>
              {t("مبيعات", "Sales")}
              <strong>{num(s.sales)}</strong>
            </div>
            <div>
              {t("العمولات", "Revenue")}
              <strong>{cash(s.revenue)}</strong>
            </div>
            <div>
              {t("الصافي", "Net")}
              <strong>{cash(s.net)}</strong>
            </div>
          </div>
          {s.leak && (
            <div className="protip">
              {t("أكبر فقد للزوار", "Largest drop")} · {s.leak.name} ·{" "}
              {num(s.leak.loss)}
            </div>
          )}
          {g.nodes
            .filter((x) => x.actual !== "")
            .map((x) => (
              <div key={x.id} className="proline">
                {x.name} · Δ <b>{num(x.actual - (s.counts.get(x.id) || 0))}</b>
              </div>
            ))}
        </Card>
      </div>
    </>
  );
}

function Revenue() {
  const { t, rows, db, modal, go, commit, l, days } = use(),
    [key, K] = useState("content"),
    [id, I] = useState(null),
    [match, M] = useState({});
  const {
    rows: all,
    total,
    rest,
    matched,
    coverage,
    unknown,
  } = attribute(db, rows);
  const dimensions = {
    content: t("المنشور", "Post"),
    link: t("الرابط", "Link"),
    channel: t("القناة", "Channel"),
    campaign: t("الحملة", "Campaign"),
    angle: t("الزاوية", "Angle"),
    product: t("المنتج", "Product"),
    method: t("طريقة المطابقة", "Match type"),
  };
  const methods = {
    link: t("رابط مرتبط", "Linked"),
    manual: t("منشور مسجل", "Recorded post"),
    missing: t("ناقص", "Missing"),
    conflict: t("تعارض", "Conflict"),
  };
  function label(k, id) {
    const tbl = {
      link: "links",
      content: "content",
      campaign: "plans",
      product: "products",
    }[k];
    return !id
      ? t("غير محدد", "Unknown")
      : tbl
        ? db[tbl].find((x) => x.id === id)?.name || id
        : k === "method"
          ? methods[id]
          : id;
  }
  const groups = group(all, key),
    shown = (
      id === null
        ? all
        : id === "!rest"
          ? rest
          : all.filter((r) => (r[key] || "") === id)
    ).sort((a, b) => b.date.localeCompare(a.date));
  function assign(r) {
    const post = db.content.find((x) => x.id === match[r.id]);
    if (!post) return;
    const link = db.links.find((x) => x.id === r.link),
      clear =
        link &&
        ((link.content && link.content !== post.id) ||
          (link.product && post.product && link.product !== post.product));
    if (
      clear &&
      !confirm(
        t(
          "الرابط متعارض. فصل الرابط من السجل وتثبيت المنشور المختار؟",
          "Detach conflicting link and assign selected post?",
        ),
      )
    )
      return;
    if (
      commit({
        ...db,
        records: db.records.map((x) =>
          x.id === r.id
            ? {
                ...x,
                product: post.product || x.product,
                content: post.id,
                channel: post.channel,
                link: clear ? "" : x.link,
              }
            : x,
        ),
      })
    )
      M({});
  }
  return (
    <>
      <Card
        cls="prohero"
        title={t("العمولات المنسوبة لمنشور", "Commission traced to posts")}
        extra={
          <button onClick={() => modal({ kind: "import" })}>
            {t("استيراد", "Import")}
          </button>
        }
      >
        <div className="row wrap">
          <div className="proring" style={{ "--pct": (coverage || 0) + "%" }}>
            <strong>{coverage == null ? "—" : num(coverage, 1) + "%"}</strong>
          </div>
          <div className="grow">
            <Totals data={total} keys="revenue pending rejected cost net" />
            <div className="row spread wrap">
              <b>
                {cash(matched.revenue)} / {cash(total.revenue)}
              </b>
              <button onClick={() => I("!rest")}>
                {t("مراجعة", "Review")} {rest.length} · {cash(unknown.revenue)}
              </button>
            </div>
          </div>
        </div>
        <small>
          {t(
            "التغطية من العمولات المعتمدة والمدفوعة. المطابقة حسب سجل المنشور أو رابطه المحفوظ. تجميع القنوات والمنتجات يشمل أيضًا بيانات السجلات غير المنسوبة.",
            "Coverage uses paid & approved commissions linked via saved post or URL record. Product and channel totals include unmatched records.",
          )}
        </small>
        <div className="row wrap">
          <button onClick={() => go("report")}>
            {t("تسجيل نتائج", "Log results")}
          </button>
          <button onClick={() => go("manager")}>
            {t("تحليل الأداء مع المدير", "Manager review")}
          </button>
        </div>
      </Card>
      <Card
        title={t("مساهمة كل مصدر", "Source performance")}
        extra={
          <select
            aria-label="Group"
            value={key}
            onChange={(e) => {
              K(e.target.value);
              I(null);
            }}
          >
            {Object.entries(dimensions).map(([k, a]) => (
              <option key={k} value={k}>
                {a}
              </option>
            ))}
          </select>
        }
      >
        <div className="protable">
          <table>
            <thead>
              <tr>
                {[
                  dimensions[key],
                  ...["clicks", "sales", "revenue", "cost", "net", "epc"].map(
                    l,
                  ),
                ].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {groups.map((x) => (
                <tr key={x.id}>
                  <td>
                    <button
                      className={x.id === id ? "primary" : ""}
                      onClick={() => I(x.id)}
                    >
                      {label(key, x.id)}
                    </button>
                    <progress max={total.revenue || 1} value={x.revenue} />
                  </td>
                  <td>{x.clicks}</td>
                  <td>{x.sales}</td>
                  {["revenue", "cost", "net", "epc"].map((k) => (
                    <td key={k} dir="ltr">
                      {cash(x[k])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card
        title={
          (id === "!rest"
            ? t("بحاجة لمراجعة", "Needs review")
            : id === null
              ? t("كل السجلات", "All records")
              : label(key, id)) +
          " · " +
          shown.length
        }
        extra={
          <div className="row">
            <button onClick={() => I(null)}>{t("الكل", "All")}</button>
            <button
              disabled={!shown.length}
              onClick={() =>
                csv(
                  "attribution",
                  shown.map((r) => ({
                    ...r,
                    postName: label("content", r.content),
                    linkName: label("link", r.link),
                    plan: label("campaign", r.campaign),
                  })),
                )
              }
            >
              ↓ CSV
            </button>
          </div>
        }
      >
        {!shown.length && <Zero />}
        {shown.map((r) => (
          <details className="propost" key={r.id}>
            <summary>
              {r.date} · {label("content", r.content)} · {cash(r.amount)} ·{" "}
              {l(r.status)} · {methods[r.method]}
            </summary>
            <p>
              {r.name} · {label("link", r.link)} · {r.channel} ·{" "}
              {label("product", r.product)}
            </p>
            <Totals data={stats([r])} keys="clicks sales cost net" />
            <div className="row wrap">
              <select
                aria-label="Assign"
                value={match[r.id] || ""}
                onChange={(e) => M({ ...match, [r.id]: e.target.value })}
              >
                <option value="">
                  {t("تحديد منشور يدويًا", "Assign manually")}
                </option>
                {db.content
                  .filter(
                    (c) =>
                      c.project === r.project &&
                      (!r.product || !c.product || c.product === r.product),
                  )
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
              <button disabled={!match[r.id]} onClick={() => assign(r)}>
                {t("تأكيد الربط", "Confirm match")}
              </button>
            </div>
          </details>
        ))}
      </Card>
    </>
  );
}
function Manager() {
  const { t, db, rows, previous, days, go, commit, filter, title, edit } =
      use(),
    [cfg, C] = useState({ goal: 1000, minutes: 120 }),
    [question, Q] = useState("profit"),
    [ai, A] = useState(""),
    [skip, S] = useState([]);
  const d = decisions({ ...db, links: filter("links") }, rows, previous, t),
    s = d.now.total,
    b = d.before.total,
    f = fields(cfg, C);
  const questions = {
    profit: t("ليه الربح اتغيّر؟", "Why did profit change?"),
    time: t("وقتي بيروح فين؟", "Where is my time going?"),
    winner: t("أروّج لإيه؟", "What should I promote?"),
    goal: t("أوصل للهدف إزاي؟", "How to hit my target?"),
  };
  const delta = s.revenue - b.revenue,
    unit = s.clicks ? s.net / s.clicks : 0;
  const project = (x) =>
    db.products.find((p) => p.id === x.id)?.project ||
    (x.key === "gaps"
      ? d.now.rest[0]?.project
      : x.key === "expiry"
        ? filter("links").find((l) => l.expiry && l.expiry <= day(3))?.project
        : null) ||
    filter("projects")[0]?.id;
  const pending = d.items.filter(
    (x) =>
      !db.tasks.some(
        (y) =>
          y.manager === x.key + x.id &&
          y.date === day() &&
          y.project === project(x),
      ),
  );
  let left = cfg.minutes;
  const selected = pending.filter(
    (x) =>
      !skip.includes(x.key) && x.minutes <= left && (left -= x.minutes) >= 0,
  );
  function add() {
    const tasks = selected.map((x) => ({
      id: uid(),
      name: x.title,
      project: project(x),
      date: day(),
      minutes: x.minutes,
      priority: x.priority,
      manager: x.key + x.id,
      notes: x.body,
      done: false,
    }));
    commit({ ...db, tasks: [...tasks, ...db.tasks] });
  }
  const channels = group(d.now.rows, "channel").sort(
    (a, b) => b.hours - a.hours,
  );
  const products = d.products.map((x) => ({
    ...x,
    name: db.products.find((y) => y.id === x.id)?.name,
  }));
  if (!filter("projects").length) return <Start />;
  return (
    <>
      <Card
        cls="prohero"
        title={t("مراجعة آخر ", "Review · ") + days + t(" يوم", " days")}
        extra={
          <button onClick={() => go("revenue")}>
            {t("مصادر البيانات", "View sources")}
          </button>
        }
      >
        <Totals data={s} keys="clicks revenue cost net hourly" />
        <div className="row wrap">
          {Object.entries(questions).map(([k, a]) => (
            <button
              key={k}
              className={question === k ? "primary" : ""}
              onClick={() => Q(k)}
            >
              {a}
            </button>
          ))}
        </div>
        {!rows.length ? (
          <Zero />
        ) : question === "profit" ? (
          !previous.length ? (
            t("الفترة السابقة بلا سجلات للمقارنة", "No prior comparison data")
          ) : (
            <>
              <div className="proline">
                {t("تغير الصافي", "Net change")} · {cash(b.net)} → {cash(s.net)}
                <b dir="ltr">{cash(d.delta)}</b>
              </div>
              {(s.clicks && b.clicks
                ? [
                    [t("أثر حجم النقرات", "Click volume effect"), d.volume],
                    [t("أثر العائد لكل نقرة", "EPC effect"), delta - d.volume],
                  ]
                : [[t("تغيّر العمولة", "Commission change"), delta]]
              )
                .concat([[t("أثر تغيّر التكلفة", "Cost effect"), d.cost]])
                .map(([a, v]) => (
                  <div className="proline" key={a}>
                    {a}
                    <b dir="ltr" className={v < 0 ? "minus" : "plus"}>
                      {cash(v)}
                    </b>
                  </div>
                ))}
              <small>
                {t(
                  "تفكيك حسابي للفارق عن الفترة السابقة بنفس الطول. افحص العمولات المعلقة قبل اتخاذ قرار.",
                  "Arithmetic breakdown against the preceding equal period. Check pending payouts first.",
                )}
              </small>
            </>
          )
        ) : question === "time" ? (
          channels.map((x) => (
            <div className="proline" key={x.id}>
              {x.id} · {num(x.hours)}h<b>{cash(x.hourly)} / h</b>
            </div>
          ))
        ) : question === "winner" ? (
          products.map((x) => (
            <div className="proline" key={x.id}>
              {x.name} · {cash(x.net)} · {x.sales} {t("مبيعات", "sales")}
              <button onClick={() => go(x.net > 0 ? "pilot" : "intel", x.id)}>
                {x.net > 0
                  ? t("اختبار حملة", "Test campaign")
                  : t("تحليل", "Inspect")}
              </button>
            </div>
          ))
        ) : (
          <>
            {f("goal", t("هدف صافي الفترة $", "Period net target $"), "number")}
            <div className="protip">
              {cfg.goal <= s.net
                ? t("وصلت للهدف", "Goal reached")
                : unit > 0
                  ? t(
                      "نقرات إضافية بنفس صافي العائد للنقرة · ",
                      "Extra clicks at current net per click · ",
                    ) + num(Math.ceil((cfg.goal - s.net) / unit))
                  : t(
                      "لا يمكن تقدير الزيارات قبل تحقيق صافي موجب ونقرات مسجلة",
                      "Positive net and clicks needed for an estimate",
                    )}
            </div>
          </>
        )}
        <AI
          data={{
            days,
            current: s,
            previous: b,
            coverage: d.now.coverage,
            channels: channels.slice(0, 10),
            products: products.slice(0, 10),
            ...cfg,
          }}
          question={t(
            "حلل الأداء ورتب أولويات اليوم مع الأدلة من الأرقام",
            "Analyze performance and prioritize today with evidence",
          )}
          done={A}
        />
        {ai && (
          <>
            <div className="pre">{ai}</div>
            <button
              onClick={() =>
                edit("tasks", {
                  name: t(
                    "مراجعة توصية المدير",
                    "Review manager recommendation",
                  ),
                  notes: ai,
                  minutes: 20,
                })
              }
            >
              {t(
                "تحويل الرد لمهمة قابلة للتعديل",
                "Turn reply into an editable task",
              )}
            </button>
          </>
        )}
      </Card>
      <Card
        title={t("خطة اليوم", "Today’s plan")}
        extra={f(
          "minutes",
          t("الدقائق المتاحة", "Available minutes"),
          "number",
          null,
          1440,
        )}
      >
        {pending.map((x) => (
          <div key={x.key} className="proline">
            <input
              type="checkbox"
              checked={selected.includes(x)}
              disabled={!selected.includes(x) && x.minutes > left}
              onChange={(e) =>
                S(
                  e.target.checked
                    ? skip.filter((y) => y !== x.key)
                    : [...skip, x.key],
                )
              }
            />
            <div className="grow">
              <b>
                {x.title} · {x.minutes}m
              </b>
              <div>{x.body}</div>
              <small>
                {filter("projects").find((y) => y.id === project(x))?.name}
              </small>
            </div>
            <button onClick={() => go(x.page, x.id)}>
              {title(x.page)}
              <ArrowUpRight size={14} />
            </button>
          </div>
        ))}
        <div className="row wrap">
          <button className="primary" disabled={!selected.length} onClick={add}>
            {t("اعتماد المهام", "Add tasks")} · {cfg.minutes - left} /{" "}
            {cfg.minutes}m
          </button>
          <button onClick={() => go("tasks")}>{title("tasks")}</button>
        </div>
      </Card>
    </>
  );
}
