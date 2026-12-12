import React, { useState } from "react";
import {
  Search,
  ArrowUpRight,
  Download,
  Plus,
  Check,
  RefreshCw,
} from "lucide-react";
import Papa from "papaparse";
import { use, Card, Zero, Totals, cash, num } from "./ui";
import { csv, copy } from "./manage";
import { score, classify } from "./engine";
import { uid, day, validURL, channels, stats, track } from "./model";
export function SelectOffer({ value, set, blank }) {
  const { filter, t } = use();
  return (
    <select
      value={value}
      onChange={(e) => set(e.target.value)}
      aria-label={t("المنتج", "Product")}
    >
      {blank && <option value="">{blank}</option>}
      {filter("products").map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </select>
  );
}
async function inspect(url, check = false) {
  const res = await fetch("/api/offer", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, check }),
  });
  if (!res.ok) throw Error();
  return res.json();
}
export function Analyzer() {
  const ctx = use(),
    { t, ar, filter, rows, l, edit, go, notify } = ctx,
    offers = filter("products"),
    blank = {
      url: "",
      name: "",
      fee: 0,
      cvr: 0,
      demand: 3,
      competition: 3,
      cookie: 0,
    };
  const [p, set] = useState(
      offers.find((x) => x.id === ctx.focus) || offers[0] || blank,
    ),
    [loading, busy] = useState(false),
    [info, note] = useState("");
  const x = classify([p.name, p.notes, p.url].join(" ")),
    index = ar ? 0 : 1,
    who = p.audience || x[1][index],
    issue = p.problem || x[2][index],
    demo = x[3][index],
    result = score(p),
    actual = stats(rows.filter((r) => r.product === p.id));
  const report = [
    [t("الجمهور المحتمل", "Potential buyers"), who],
    [t("المشكلة والدافع", "Pain point"), issue],
    [
      t("اعتراض يستحق الاختبار", "Likely objection"),
      p.price
        ? t("هل الفائدة تبرر دفع ", "Does the outcome justify ") +
          cash(p.price) +
          "؟"
        : t(
            "هل يوجد دليل على النتيجة قبل الشراء؟",
            "What evidence is available before purchase?",
          ),
    ],
    [
      t("الميزة التي ستختبرها", "Claim to verify"),
      p.benefit ||
        t(
          "حدد ميزة قابلة للقياس من صفحة المنتج",
          "Choose a measurable benefit from the page",
        ),
    ],
    [t("اقتراح للمحتوى", "Creative direction"), x[4] + " · " + demo],
    [
      t("البدائل", "Alternatives"),
      offers
        .filter((r) => r.id !== p.id && r.project === p.project)
        .slice(0, 4)
        .map((r) => r.name)
        .join(" • ") ||
        t(
          "قارن بالحل اليدوي وتكلفته قبل طرح بدائل مدفوعة.",
          "Benchmark against the manual alternative and its cost.",
        ),
    ],
    [
      t("قرار مبدئي", "Next step"),
      !p.fee || !p.cvr
        ? t(
            "أكمل العمولة ومعدل التحويل لتقدير العائد.",
            "Add commission and conversion estimates.",
          )
        : actual.clicks && actual.net < 0
          ? t(
              "راجع المصروفات قبل توسيع الحملة.",
              "Inspect costs before scaling.",
            )
          : t(
              "ابدأ باختبار صغير. الحد النظري لسعر النقرة قبل التكاليف الأخرى ",
              "Run a pilot. Gross break-even CPC ",
            ) + cash((p.fee * p.cvr) / 100),
    ],
  ];
  const reportText = [
    p.name,
    p.url,
    result.total + "/100",
    ...report.map((a) => a.join(" • ")),
  ].join("\n");
  async function load() {
    busy(true);
    note("");
    try {
      const data = await inspect(p.url);
      if (!data.name && !data.notes) throw Error();
      set({
        ...p,
        name: data.name || p.name,
        notes: data.notes || p.notes,
        price:
          data.currency === "USD" && Number(data.price) > 0
            ? Number(data.price)
            : p.price,
      });
      note(
        t("راجع المقتطف المستورد. ", "Review the extracted metadata. ") +
          (data.price ? data.price + " " + data.currency : ""),
      );
    } catch {
      note(
        t(
          "تعذر قراءة بيانات الصفحة. الصق الوصف وأدخل السعر يدويًا.",
          "Metadata unavailable. Paste the description and price manually.",
        ),
      );
    } finally {
      busy(false);
    }
  }
  return (
    <div className="two equal">
      <Card title={t("بيانات العرض", "Offer inputs")}>
        <div className="stack">
          <SelectOffer
            value={p.id || ""}
            blank={t("تحليل منتج جديد", "Analyze a new product")}
            set={(id) => {
              set(offers.find((p) => p.id === id) || blank);
              note("");
            }}
          />
          <div className="row">
            <input
              dir="ltr"
              className="grow"
              placeholder="https://…"
              value={p.url || ""}
              onChange={(e) => set({ ...p, url: e.target.value })}
            />
            <button disabled={loading || !validURL(p.url)} onClick={load}>
              <Search size={16} />
              {loading ? "…" : t("قراءة الصفحة", "Read page")}
            </button>
          </div>
          <small>
            {info ||
              t(
                "استخدم صفحة المنتج العامة عبر HTTPS دون رابط العمولة. القراءة ترسل العنوان لخادم التطبيق.",
                "Use a public HTTPS product URL without affiliate tags. The server fetches it on request.",
              )}
          </small>
          <label>
            {l("name")}
            <input
              value={p.name}
              onChange={(e) => set({ ...p, name: e.target.value })}
            />
          </label>
          <textarea
            rows={4}
            placeholder={t("وصف المنتج", "Product description")}
            value={p.notes || ""}
            onChange={(e) => set({ ...p, notes: e.target.value })}
          />
          <div className="fields">
            {[
              "price",
              "fee",
              "cvr",
              "cookie",
              "demand",
              "competition",
              "audience",
              "problem",
              "benefit",
              "network",
            ].map((k, i) => (
              <label key={k}>
                {l(k)}
                <input
                  value={p[k] ?? ""}
                  type={i < 6 ? "number" : "text"}
                  min={0}
                  step="any"
                  onChange={(e) =>
                    set({
                      ...p,
                      [k]:
                        i >= 6 || !e.target.value
                          ? e.target.value
                          : Math.max(
                              i >= 4 ? 1 : 0,
                              Math.min(
                                i >= 4 ? 5 : i === 2 ? 100 : 1e8,
                                +e.target.value,
                              ),
                            ),
                    })
                  }
                />
              </label>
            ))}
          </div>
          <button
            className="primary"
            onClick={() =>
              edit("products", { ...p, audience: who, problem: issue })
            }
          >
            {t("مراجعة وحفظ المنتج", "Review and save offer")}
          </button>
        </div>
      </Card>
      <Card
        title={t("جاهزية العرض", "Offer readiness")}
        extra={
          <b dir="ltr" className="score">
            {result.total} / 100
          </b>
        }
      >
        {result.parts.map((v, i) => (
          <div key={i} className="row gauge">
            <span>
              {
                [
                  l("demand"),
                  t("سهولة المنافسة", "Competition fit"),
                  t("العائد المتوقع", "Expected EPC"),
                  l("cookie"),
                  t("اكتمال البيانات", "Data quality"),
                ][i]
              }
            </span>
            <progress value={v} max={[25, 20, 25, 10, 20][i]} />
            <b dir="ltr">
              {num(v, 1)} / {[25, 20, 25, 10, 20][i]}
            </b>
          </div>
        ))}
        <p>
          {t(
            "تقدير من الحقول المدخلة. الجمهور والنصائح فرضيات لاختبارها.",
            "Scores use the inputs above. Audience and creative suggestions are hypotheses.",
          )}
        </p>
        {report.map(([k, v]) => (
          <div className="item" key={k}>
            <small>{k}</small>
            <div>{v}</div>
          </div>
        ))}
        <div className="row wrap bar">
          <button onClick={() => copy(reportText, ctx)}>
            {t("نسخ التقرير", "Copy report")}
          </button>
          <button
            onClick={() =>
              edit("assets", {
                name: p.name || t("تقرير المنتج", "Product brief"),
                project: p.project,
                product: p.id,
                notes: reportText,
                kind: "report",
              })
            }
          >
            {t("حفظ التقرير", "Save report")}
          </button>
          {p.id && (
            <button onClick={() => go("advisor", p.id)}>
              {t("تحليل متعمق بالذكاء الاصطناعي", "Deeper AI analysis")}
            </button>
          )}
          <button disabled={!p.id} onClick={() => go("launch", p.id)}>
            {t("تجهيز حملة", "Build campaign")}
          </button>
          <button disabled={!p.id} onClick={() => go("angles", p.id)}>
            {t("اقتراح زوايا", "Build angles")}
          </button>
        </div>
      </Card>
    </div>
  );
}
export function Finder() {
  const { t, filter, db, commit, edit, notify, go, l } = use(),
    [f, set] = useState({
      q: "",
      min: 0,
      network: "",
      channel: "",
      market: "",
      cookie: 0,
      trend: false,
      kit: false,
      volume: 0,
      competition: 5,
    }),
    [batch, preview] = useState([]),
    [error, fail] = useState(""),
    [project, pick] = useState(filter("projects")[0]?.id || "");
  const offers = [...batch, ...filter("products")],
    change = (k, value) => set({ ...f, [k]: value });
  const data = offers
    .filter(
      (p) =>
        [p.name, p.network, p.audience, p.problem]
          .join(" ")
          .toLowerCase()
          .includes(f.q.toLowerCase()) &&
        (!f.network || p.network === f.network) &&
        (!f.channel ||
          p.traffic?.toLowerCase().includes(f.channel.toLowerCase())) &&
        (!f.market ||
          p.market?.toUpperCase().includes(f.market.toUpperCase())) &&
        (+p.fee || 0) >= f.min &&
        (+p.cookie || 0) >= f.cookie &&
        (+p.volume || 0) >= f.volume &&
        (!f.trend || p.growth > 0) &&
        (!f.kit || p.kit === "yes") &&
        (+p.competition || 5) <= f.competition,
    )
    .sort((a, b) => score(b).total - score(a).total);
  const sample = {
    name: "Sample product",
    network: "Sample",
    url: "https://example.org",
    price: 90,
    fee: 32,
    cvr: 2,
    cookie: 30,
    demand: 4,
    competition: 2,
    volume: 1200,
    growth: 10,
    market: "US",
    traffic: "Pinterest|YouTube",
    kit: "yes",
  };
  async function importFile(e) {
    fail("");
    preview([]);
    try {
      const file = e.target.files[0];
      if (!project || file.size > 2000000) throw Error();
      const r = Papa.parse(await file.text(), {
        header: true,
        skipEmptyLines: "greedy",
        transformHeader: (x) => x.trim().toLowerCase(),
      });
      if (r.errors.length || r.data.length > 2000) throw Error();
      let seen = new Set(
        db.products
          .filter((x) => x.project === project)
          .map((x) => (x.name + "|" + x.network).toLowerCase()),
      );
      const list = [];
      for (const item of r.data) {
        const p = { project, id: uid(), status: "active" };
        for (let [k, val] of Object.entries(sample)) {
          let a = item[k]?.trim() || "";
          if (typeof val === "number") {
            if (!a && ["volume", "growth"].includes(k)) continue;
            a = Number(a || (["demand", "competition"].includes(k) ? 3 : 0));
            if (
              !Number.isFinite(a) ||
              (k !== "growth" && a < 0) ||
              (k === "cvr" && a > 100) ||
              (["demand", "competition"].includes(k) && (a < 1 || a > 5))
            )
              throw Error();
          }
          p[k] = a;
        }
        if (!p.name || !p.network || (p.url && !validURL(p.url))) throw Error();
        let key = (p.name + "|" + p.network).toLowerCase();
        if (!seen.has(key)) {
          list.push(p);
          seen.add(key);
        }
      }
      if (!list.length) fail(t("مكرر أو فارغ", "No new rows"));
      preview(list);
    } catch {
      fail(
        t(
          "راجع النموذج وأسماء الأعمدة والأرقام والمشروع المختار",
          "Check the template, values and destination project",
        ),
      );
    } finally {
      e.target.value = "";
    }
  }
  const next = data.filter((p) => batch.includes(p));
  return (
    <>
      <Card
        title={t("مصادر الفرص", "Offer sources")}
        extra={
          <button onClick={() => csv("catalog-template", [sample])}>
            <Download size={15} />
            {t("نموذج CSV", "CSV template")}
          </button>
        }
      >
        <p>
          {t(
            "ابحث في منتجاتك واستورد عروضًا جديدة من تقارير الشبكات حسب النموذج. حجم البحث والنمو والمصادر المسموحة من بياناتك. الشرطة تعني أن المعلومة غير متاحة.",
            "Search saved products and import network offers using the template. Volume, growth and traffic permissions come from your catalog. A dash indicates unknown data.",
          )}
        </p>
        <div className="row wrap">
          <select
            value={project}
            onChange={(e) => {
              pick(e.target.value);
              preview([]);
            }}
          >
            {filter("projects").map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          {project ? (
            <label className="btn">
              {t("استيراد كتالوج", "Load catalog")}
              <input hidden type="file" accept=".csv" onChange={importFile} />
            </label>
          ) : (
            <button onClick={() => edit("projects")}>
              {t("أنشئ مشروعًا", "Create project")}
            </button>
          )}
          {!!batch.length && (
            <button
              className="primary"
              disabled={!next.length}
              onClick={() => {
                if (commit({ ...db, products: [...next, ...db.products] }))
                  preview(batch.filter((p) => !next.includes(p)));
              }}
            >
              {t("حفظ العروض المطابقة", "Save matches")} ({next.length})
            </button>
          )}
          <small>{error}</small>
        </div>
      </Card>
      <Card
        title={t("فلترة الفرص", "Find opportunities")}
        extra={
          <b>
            {data.length} / {offers.length}
          </b>
        }
      >
        <div className="toolfields">
          {["q", "min", "cookie", "market", "volume", "competition"].map(
            (k, i) => (
              <label key={k}>
                {
                  [
                    t("كلمة البحث", "Keyword"),
                    t("أقل عمولة $", "Min. fee $"),
                    t("أقل مدة كوكيز", "Min. cookie days"),
                    t("الدولة", "Country"),
                    t("أقل حجم بحث", "Min. volume"),
                    t("أعلى منافسة", "Max. competition"),
                  ][i]
                }
                <input
                  type={[0, 3].includes(i) ? "text" : "number"}
                  value={f[k]}
                  onChange={(e) => change(k, e.target.value)}
                />
              </label>
            ),
          )}
          {["network", "channel"].map((k) => (
            <label key={k}>
              {l(k)}
              <select value={f[k]} onChange={(e) => change(k, e.target.value)}>
                <option value="">{t("الكل", "All")}</option>
                {(k === "network"
                  ? [...new Set(offers.map((x) => x.network).filter(Boolean))]
                  : channels
                ).map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <div className="row wrap bar">
          {["trend", "kit"].map((k, i) => (
            <button
              key={k}
              className={f[k] ? "primary" : ""}
              onClick={() => change(k, !f[k])}
            >
              {f[k] && <Check size={15} />}
              {i
                ? t("مواد ترويجية متاحة", "Creatives available")
                : t("نمو إيجابي", "Positive growth")}
            </button>
          ))}
          <button onClick={() => go("research")}>
            {t("مقارنة المحفوظات", "Compare saved offers")}
          </button>
          <button
            disabled={!data.length}
            onClick={() =>
              csv(
                "shortlist",
                data.map((p) =>
                  Object.fromEntries(
                    Object.keys(sample).map((k) => [k, p[k] ?? ""]),
                  ),
                ),
              )
            }
          >
            CSV
          </button>
        </div>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {[
                  l("product"),
                  l("network"),
                  l("fee"),
                  l("cookie"),
                  l("market"),
                  l("traffic"),
                  l("volume"),
                  l("growth"),
                  "/100",
                ].map((k) => (
                  <th key={k}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((p) => (
                <tr
                  key={p.id}
                  onClick={() =>
                    batch.includes(p)
                      ? notify(t("احفظ النتائج أولًا", "Save matches first"))
                      : go("analyze", p.id)
                  }
                >
                  <td>
                    {batch.includes(p) ? "+ " : ""}
                    {p.name}
                  </td>
                  <td>{p.network}</td>
                  <td>{cash(p.fee)}</td>
                  <td>{p.cookie}</td>
                  <td>{p.market || "—"}</td>
                  <td>{p.traffic || "—"}</td>
                  <td>{num(p.volume)}</td>
                  <td>{p.growth == null ? "—" : p.growth + "%"}</td>
                  <td className="win">{score(p).total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!data.length && <Zero />}
      </Card>
    </>
  );
}
export function LinkChecks() {
  const { t, filter, edit } = use(),
    [state, set] = useState({});
  const links = filter("links");
  if (!links.length) return null;
  async function check(r) {
    set((v) => ({ ...v, [r.id]: "…" }));
    let msg = t("تعذر التحقق", "Unverified");
    try {
      let x = await inspect(track(r), true);
      msg =
        x.status +
        " · " +
        (x.status < 300
          ? t("متاح", "Available")
          : x.status === 404 || x.status === 410
            ? t("راجع الرابط", "Check URL")
            : msg);
    } catch {}
    set((v) => ({ ...v, [r.id]: msg }));
  }
  return (
    <Card title={t("صلاحية الروابط", "Link health")}>
      <details>
        <summary>
          {t(
            "فحص الوجهة وتواريخ الانتهاء",
            "Check destinations and expirations",
          )}{" "}
          ({links.filter((r) => r.expiry && r.expiry <= day(7)).length}{" "}
          {t("تحتاج مراجعة", "need review")})
        </summary>
        <p>
          {t(
            "الفحص يرسل طلب HEAD لوجهة HTTPS عبر الخادم، وقد تسجله الشبكة كزيارة. بعض الصفحات تمنع هذا الفحص.",
            "A server-side HTTPS HEAD request may register a visit. Some sites block these checks.",
          )}
        </p>
        {links.map((r) => (
          <div className="item row wrap" key={r.id}>
            <button className="plain grow" onClick={() => edit("links", r)}>
              {r.name}
            </button>
            <b className={r.expiry && r.expiry <= day(7) ? "accent" : ""}>
              {r.expiry || "—"}
            </b>
            <small>{state[r.id]}</small>
            <button disabled={state[r.id] === "…"} onClick={() => check(r)}>
              <RefreshCw size={14} />
              {t("فحص", "Check")}
            </button>
          </div>
        ))}
      </details>
    </Card>
  );
}
