import React, { useState as state } from "react";
import { use, Card, Zero, cash, intelPages } from "./ui";
import { ChevronDown, ScanSearch } from "lucide-react";
import { day, uid } from "./model";
import { attribute } from "./strategy.js";
import { csv, copy } from "./manage";
import {
  rank,
  readSeries,
  trendStats,
  analyzeCopy,
  watchResult,
  taskFor,
} from "./intelligence.js";
const stamp = (x) => new Date(x).toLocaleString();
const fmt = (x) => (x == null ? "—" : Number(x.toFixed(2)));
const matches = (s, q) => s.toLowerCase().includes(q.trim().toLowerCase());
async function request(url, body) {
  const r = await fetch(
    url,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(16000),
        }
      : { signal: AbortSignal.timeout(16000) },
  );
  if (!r.ok) throw Error();
  return r.json();
}
const search = (q) =>
  request("/api/programs?q=" + encodeURIComponent(q.slice(0, 90)));
function workspace({ filter, db, t }) {
  const current = filter("projects")[0];
  const project = current || {
    id: uid(),
    name: t("أبحاث السوق", "Market research"),
    status: "active",
    goal: 0,
    channel: "Instagram",
    market: "",
  };
  return {
    project: project.id,
    projects: current ? db.projects : [project, ...db.projects],
  };
}
function patch({ commit, db }, p, v) {
  return commit({
    ...db,
    products: db.products.map((x) => (x.id === p.id ? { ...x, ...v } : x)),
  });
}
function saved({ filter, focus }, builder) {
  try {
    return JSON.parse(
      filter("assets").find((x) => x.builder === builder && x.id === focus)
        .design,
    );
  } catch {
    return null;
  }
}
function Save({ builder, data, name }) {
  const c = use(),
    { commit, db, t, filter, go } = c;
  return (
    <div className="row wrap">
      {data && (
        <button
          onClick={() => {
            const { project, projects } = workspace(c);
            commit({
              ...db,
              projects,
              assets: [
                {
                  id: uid(),
                  name: name + " · " + day(),
                  project,
                  builder,
                  kind: "file",
                  design: JSON.stringify(data),
                },
                ...db.assets,
              ],
            });
          }}
        >
          {t("حفظ نسخة في المكتبة", "Save to library")}
        </button>
      )}
      <select
        aria-label="Saved"
        value=""
        onChange={(e) => go(builder, e.target.value)}
      >
        <option value="" disabled>
          {t("فتح نسخة محفوظة", "Open snapshot")}
        </option>
        {filter("assets")
          .filter((x) => x.builder === builder)
          .map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
      </select>
    </div>
  );
}
export function Nav8({ page, home }) {
  const { t, go, title } = use();
  const menu = (
    <div className="probar nav7">
      {intelPages.map(([k, I], i) => (
        <button key={k} aria-current={page === k} onClick={() => go(k)}>
          <I size={22} />
          <span>{title(k)}</span>
          <small>0{i + 1}</small>
        </button>
      ))}
    </div>
  );
  return home ? (
    <details className="entry7">
      <summary>
        <ScanSearch size={21} />
        <b>{t("ذكاء السوق", "Market intelligence")}</b>
        <span>Products · Trends · Alerts</span>
        <ChevronDown size={18} />
      </summary>
      {menu}
    </details>
  ) : (
    menu
  );
}
export function Intelligence({ page }) {
  const Page = { winners: Finder, rivals: Rivals, radar: Radar, watch: Watch }[
    page
  ];
  return (
    <div className="stack pro intel8">
      <Nav8 page={page} />
      <Page />
    </div>
  );
}
function Finder() {
  const c = use(),
    { db, t, filter, go, focus, rows, commit } = c;
  const [q, Q] = state(focus),
    [mode, M] = state("organic"),
    [market, G] = state(""),
    [min, F] = state(""),
    [only, O] = state(false),
    [remote, R] = state(null),
    [ids, I] = state([]),
    [sort, S] = state("score");
  const products = filter("products").map((p) => ({
      ...p,
      market:
        p.market ||
        (!p.registry && db.projects.find((x) => x.id === p.project)?.market) ||
        "",
    })),
    data = attribute(db, rows).rows;
  const list = products
    .filter((p) =>
      ids.length >= 2
        ? ids.includes(p.id)
        : matches(
            [p.name, p.category, p.niche, p.notes, p.network, p.audience].join(
              " ",
            ),
            q,
          ) &&
          (!market || market === p.market) &&
          (!min || +p.fee >= +min) &&
          (!only || p.watch),
    )
    .map((p) => rank(p, data, mode))
    .sort((a, b) => (b[sort] ?? -Infinity) - (a[sort] ?? -Infinity));
  const labels = t(
    [
      "الطلب",
      "النمو",
      "سهولة المنافسة",
      "عائد النقرة",
      "جاهزية المحتوى",
      "مدة التتبع",
    ],
    [
      "Demand",
      "Growth",
      "Low competition",
      "Click value",
      "Content readiness",
      "Cookie",
    ],
  );
  function add(x) {
    const { project, projects } = workspace(c);
    const p = {
      project,
      id: uid(),
      name: x.name,
      network: "OpenAffiliate",
      registry: x.slug,
      registryRate: x.rate,
      notes: [x.notes, x.conditions].join(" "),
      category: x.category,
      cookie: x.cookie,
      url: x.url || x.page,
      watch: true,
      status: "active",
    };
    if (commit({ ...db, projects, products: [p, ...db.products] })) {
      Q("");
      G("");
      F("");
      I([]);
    }
  }
  return (
    <>
      <Card
        title={t("اختيار المنتج", "Product shortlist")}
        extra={
          <button onClick={() => go("find")}>
            {t("استيراد عروض CSV", "Import offers")}
          </button>
        }
      >
        <div className="fields">
          <label>
            {t("المنتج أو المجال", "Product or niche")}
            <input
              value={q}
              maxLength={90}
              onChange={(e) => {
                Q(e.target.value);
                R(null);
              }}
            />
          </label>
          <label>
            {t("السوق أو بلد المشروع", "Offer or project market")}
            <select value={market} onChange={(e) => G(e.target.value)}>
              <option value="">{t("الكل", "All")}</option>
              {[...new Set(products.map((p) => p.market).filter(Boolean))].map(
                (x) => (
                  <option key={x}>{x}</option>
                ),
              )}
            </select>
          </label>
          <label>
            {t("أقل عمولة بالدولار", "Minimum fee ($)")}
            <input
              type="number"
              min="0"
              value={min}
              onChange={(e) => F(e.target.value)}
            />
          </label>
          <label>
            {t("الزيارات", "Traffic")}
            <select value={mode} onChange={(e) => M(e.target.value)}>
              <option value="organic">{t("مجانية", "Organic")}</option>
              <option value="paid">{t("مدفوعة", "Paid")}</option>
            </select>
          </label>
          <label>
            {t("ترتيب حسب", "Sort by")}
            <select value={sort} onChange={(e) => S(e.target.value)}>
              <option value="score">{t("النقاط", "Score")}</option>
              <option value="margin">
                {t("عائد النقرة بعد التكلفة", "Margin per click")}
              </option>
              <option value="coverage">
                {t("اكتمال البيانات", "Coverage")}
              </option>
            </select>
          </label>
        </div>
        <div className="row wrap">
          <button
            className="primary"
            disabled={remote === true}
            onClick={async () => {
              R(true);
              try {
                R({ ...(await search(q)), query: q });
              } catch {
                R(false);
              }
            }}
          >
            {t("بحث خارجي", "Search")} · OpenAffiliate
          </button>
          <button aria-pressed={only} onClick={() => O(!only)}>
            {t("المتابعة فقط", "Watching only")}
          </button>
          {!!ids.length && (
            <button onClick={() => I([])}>
              {t("إلغاء المقارنة", "Clear comparison")} ({ids.length})
            </button>
          )}
        </div>
        {remote === false && (
          <p>
            {t(
              "تعذر الوصول للدليل. جرّب لاحقًا.",
              "Directory unavailable. Retry later.",
            )}
          </p>
        )}
        {remote?.programs && (
          <>
            <small>
              {remote.query} · {stamp(remote.checked)} ·{" "}
              {remote.programs.length} / {remote.total} ·{" "}
              {t(
                "بحث بالكلمة فقط. راجع شروط البرنامج قبل الترويج.",
                "Keyword search only. Verify program terms.",
              )}
            </small>
            {remote.programs.map((x) => (
              <div key={x.slug} className="row wrap spread">
                <a href={x.page} target="_blank" rel="noreferrer">
                  {x.name}
                </a>
                <span>
                  {x.rate || "—"} · {x.cookie ?? "—"} d
                </span>
                <button
                  disabled={products.some((p) => p.registry === x.slug)}
                  onClick={() => add(x)}
                >
                  {t("إضافة ومتابعة", "Add & watch")}
                </button>
              </div>
            ))}
          </>
        )}
      </Card>
      <Card
        title={
          ids.length >= 2
            ? t("مقارنة المحدد", "Comparison")
            : t("ترتيب عروضك", "Your ranking") + " · " + list.length
        }
        extra={
          <button
            disabled={!list.length}
            onClick={() =>
              csv(
                "ranking",
                list.map(({ p, score, coverage, margin, epc, actual }) => ({
                  name: p.name,
                  score,
                  coverage,
                  mode,
                  margin,
                  epc,
                  actual,
                })),
              )
            }
          >
            CSV ↓
          </button>
        }
      >
        <small>
          {t(
            "اختار عرضين للمقارنة. المجهول لا يضيف نقاطًا. نستخدم العمولات المقبولة والمدفوعة من 100 نقرة، وإلا نقدّر من العمولة والتحويل والمرتجعات. راجع سماح الشبكة بالإعلانات.",
            "Pick two offers to compare. Missing fields earn no points. Approved and paid EPC from 100 clicks, otherwise estimated from fee, conversion and refunds. Verify ad permissions.",
          )}
        </small>
        {!list.length && (
          <Zero
            action={
              <button onClick={() => go("intel", "new")}>
                {t("إضافة منتج", "Add product")}
              </button>
            }
          >
            {t("لا توجد نتائج مطابقة", "No matching products")}
          </Zero>
        )}
        <div className="grid8">
          {list.map(
            ({
              p,
              score,
              coverage,
              parts,
              weights,
              margin,
              actual,
              epc,
              cpc,
              s,
              channel,
            }) => (
              <article key={p.id} className="tile8">
                <div className="row spread">
                  <b>{p.name}</b>
                  <input
                    type="checkbox"
                    aria-label={p.name}
                    checked={ids.includes(p.id)}
                    disabled={ids.length === 2 && !ids.includes(p.id)}
                    onChange={(e) =>
                      I(
                        e.target.checked
                          ? [...ids, p.id]
                          : ids.filter((x) => x !== p.id),
                      )
                    }
                  />
                </div>
                <small>
                  {p.market || "—"} · {p.network} · {channel}
                </small>
                <div className="row spread">
                  <strong>
                    {score}
                    <small> /100</small>
                  </strong>
                  <span>
                    {t("اكتمال", "Coverage")} {coverage}%
                  </span>
                </div>
                <div className="meter8">
                  <div style={{ width: score + "%" }} />
                </div>
                <b>
                  {t("عائد النقرة", "Per click")} ·{" "}
                  {margin == null ? "—" : cash(margin)}{" "}
                  {actual
                    ? t("فعلي", "Observed")
                    : margin != null
                      ? t("تقديري", "Estimated")
                      : ""}
                </b>
                <small dir="ltr">
                  EPC {fmt(epc)} · CPC {mode === "paid" ? fmt(cpc) : 0} ·{" "}
                  {s.clicks} clicks
                </small>
                <small>
                  {t("العمولة", "Fee")}{" "}
                  {p.fee ? cash(p.fee) : p.registryRate || "—"} ·{" "}
                  {t("النمو", "Growth")}{" "}
                  {p.growth == null ? "—" : p.growth + "%"}
                </small>
                <details open={ids.length >= 2}>
                  <summary>{t("توزيع النقاط", "Score breakdown")}</summary>
                  {parts.map((v, i) => (
                    <div className="row spread" key={i}>
                      <small>{labels[i]}</small>
                      <b dir="ltr">
                        {v ?? "—"} / {weights[i]}
                      </b>
                    </div>
                  ))}
                  <small>{p.trendSource}</small>
                </details>
                <div className="row wrap">
                  <button
                    aria-pressed={!!p.watch}
                    onClick={() => patch(c, p, { watch: !p.watch })}
                  >
                    {p.watch ? t("متابَع", "Watching") : t("متابعة", "Watch")}
                  </button>
                  <button onClick={() => go("intel", p.id)}>
                    {t("التفاصيل", "Details")}
                  </button>
                  <button onClick={() => go("pilot", p.id)}>
                    {t("حملة", "Campaign")}
                  </button>
                </div>
              </article>
            ),
          )}
        </div>
      </Card>
    </>
  );
}
function Rivals() {
  const c = use(),
    { t, go } = c;
  const [data, D] = state(() => saved(c, "rivals")),
    [url, U] = state(""),
    [text, T] = state(""),
    [busy, B] = state(false),
    [err, E] = state(false);
  const labels = t(
    [
      "دليل اجتماعي",
      "استعجال",
      "تقليل المخاطرة",
      "تجربة",
      "مقارنة",
      "سعر",
      "إفصاح",
    ],
    [
      "Social proof",
      "Urgency",
      "Risk reversal",
      "Trial",
      "Comparison",
      "Price",
      "Disclosure",
    ],
  );
  const ideas = t(
    [
      "اعرض تجربة فعلية بنتيجة قابلة للقياس",
      "اذكر موعد انتهاء العرض إن كان موثّقًا",
      "وضّح شروط الإرجاع من المصدر",
      "اعرض خطوات الاستخدام قبل الشراء",
      "قارن ببديل بنفس الميزانية",
      "احسب التكلفة الكاملة بعد الشحن",
      "وضّح علاقتك بالبرنامج قرب الرابط",
    ],
    [
      "Show a measured result",
      "State a verified deadline if available",
      "Explain the return terms",
      "Demonstrate use before purchase",
      "Compare a similarly priced alternative",
      "Show the delivered cost",
      "Disclose your relationship near the link",
    ],
  );
  const analysis = data ? analyzeCopy(data) : [];

  async function inspect() {
    B(true);
    E(false);
    D(null);
    try {
      const x = await request("/api/offer", { url: url.trim() });
      if (!x.excerpt && !x.headlines?.length && !x.notes) throw Error();
      D({ ...x, source: url, checked: Date.now() });
    } catch {
      E(true);
    } finally {
      B(false);
    }
  }
  return (
    <>
      <Card title={t("تفكيك صفحة أو إعلان", "Page and ad review")}>
        <div className="row wrap">
          <input
            className="grow"
            dir="ltr"
            type="url"
            placeholder="https://…"
            value={url}
            onChange={(e) => U(e.target.value)}
          />
          <button
            className="primary"
            disabled={busy || !url.trim()}
            onClick={inspect}
          >
            {busy ? "…" : t("قراءة الصفحة", "Read page")}
          </button>
        </div>
        {err && (
          <p role="alert">
            {t(
              "تعذرت القراءة. الصق النص أدناه.",
              "Could not read this page. Paste text below.",
            )}
          </p>
        )}
        <textarea
          placeholder={t("أو الصق نص الإعلان هنا", "Or paste public copy here")}
          dir="auto"
          maxLength={16000}
          value={text}
          onChange={(e) => T(e.target.value)}
        />
        <button
          disabled={busy || !text.trim()}
          onClick={() => {
            const lines = text.trim().split(/\n/);
            E(false);
            D({
              source: t("نص يدوي", "Pasted copy"),
              excerpt: text,
              headlines: [lines[0].slice(0, 180)],
              actions: lines
                .filter((s) =>
                  /اشتر|سجل|اطلب|جرّ?ب|buy|try|sign up|shop|order/i.test(s),
                )
                .slice(0, 8),
              checked: Date.now(),
            });
          }}
        >
          {t("تحليل النص", "Analyze copy")}
        </button>
        <small>
          {t(
            "مطابقة لغوية للنص المتاح. غياب الإشارة لا يعني غيابها عن الصفحة الكاملة. الروابط المعروضة بدون معلمات التتبع.",
            "Text patterns only. Missing signals may be outside this sample. Links omit query strings.",
          )}
        </small>
      </Card>
      {!data && <Save builder="rivals" />}
      {data && (
        <>
          <Card title={data.name || t("رحلة الزائر", "Visitor journey")}>
            <small>
              {data.source} · {stamp(data.checked)}
            </small>
            <div className="grid8">
              {[
                data.headlines,
                data.actions,
                data.destinations?.map((x) => x.label + " → " + x.target),
              ].map((xs, i) => (
                <article className="tile8" key={i}>
                  <b>
                    {
                      t(
                        [
                          "الافتتاحية والعناوين",
                          "الدعوات للفعل",
                          "وجهات الروابط",
                        ],
                        [
                          "Hooks and headlines",
                          "Calls to action",
                          "Link destinations",
                        ],
                      )[i]
                    }
                  </b>
                  {xs?.length
                    ? xs.map((x, j) => (
                        <span dir="auto" key={j}>
                          {x}
                        </span>
                      ))
                    : "—"}
                </article>
              ))}
            </div>
            <Save
              builder="rivals"
              name={data.name || data.headlines?.[0] || data.source}
              data={data}
            />
          </Card>
          <Card title={t("الرسائل وفرص التميّز", "Evidence and opportunities")}>
            {analysis.map(({ quote, key }, i) => (
              <div key={key} className="evidence8">
                <b>{labels[i]}</b>
                {quote ? (
                  <q dir="auto">{quote}</q>
                ) : (
                  <small>
                    {t("فكرة للاختبار", "Test idea")} · {ideas[i]}
                  </small>
                )}
              </div>
            ))}
            <div className="row wrap">
              <button
                onClick={() =>
                  copy(
                    [
                      data.source,
                      ...analysis.map(
                        (x, i) =>
                          labels[i] + " — " + (x.quote || "→ " + ideas[i]),
                      ),
                    ].join("\n"),
                    c,
                  )
                }
              >
                {t("نسخ التقرير", "Copy report")}
              </button>
              <button onClick={() => go("batch")}>
                {t("إنتاج المحتوى", "Create content")}
              </button>
            </div>
          </Card>
        </>
      )}
    </>
  );
}
function Radar() {
  const c = use(),
    { t, go, filter } = c;
  const [series, S] = state(() => saved(c, "radar")),
    [geo, G] = state(series?.geo || "US"),
    [live, L] = state(null),
    [term, Q] = state(""),
    [raw, R] = state(""),
    [days, W] = state(90),
    [bad, E] = state(false),
    [pid, P] = state("");
  const products = filter("products"),
    product = products.find((x) => x.id === pid);
  function load(text) {
    try {
      if (text.length > 600000) throw Error();
      S({ geo, items: readSeries(text), checked: Date.now() });
      E(false);
    } catch {
      E(true);
      S(null);
    }
  }
  return (
    <>
      <Card
        title={t("الرائج الآن", "Trending now")}
        extra={
          <a
            target="_blank"
            rel="noreferrer"
            href={
              "https://trends.google.com/trends/explore?date=today%203-m&geo=" +
              geo +
              "&q=" +
              encodeURIComponent(term)
            }
          >
            Google Trends ↗
          </a>
        }
      >
        <div className="row wrap">
          <select
            disabled={live === true}
            value={geo}
            onChange={(e) => {
              G(e.target.value);
              L(null);
            }}
          >
            {"US EG SA AE GB CA AU DE FR IN BR KW QA JO MA"
              .split(" ")
              .map((x) => (
                <option key={x}>{x}</option>
              ))}
          </select>
          <input
            className="grow"
            value={term}
            placeholder={t(
              "فلترة أو فتح الكلمة في Google Trends",
              "Filter or explore on Google Trends",
            )}
            onChange={(e) => Q(e.target.value)}
          />
          <button
            className="primary"
            disabled={live === true}
            onClick={async () => {
              L(true);
              try {
                L(await request("/api/radar?geo=" + geo));
              } catch {
                L(false);
              }
            }}
          >
            {live === true ? "…" : t("تحديث الترندات", "Refresh trends")}
          </button>
        </div>
        <small>
          Google Trends RSS ·{" "}
          {t(
            "حركة بحث تقريبية وليست مبيعات. اضغط على الكلمة للبحث عن عروض.",
            "Approximate traffic, not sales. Select a term to find offers.",
          )}{" "}
          {live?.checked && stamp(live.checked)}
        </small>
        {live === false && (
          <p role="alert">
            {t(
              "المصدر غير متاح حاليًا. استخدم الاستيراد أدناه.",
              "Feed unavailable. Import a CSV below.",
            )}
          </p>
        )}
        {live?.rows && (
          <div className="grid8">
            {live.rows
              .filter((x) => matches(x.title, term))
              .map((x) => (
                <button
                  className="tile8"
                  key={x.title}
                  onClick={() => go("winners", x.title)}
                >
                  <b>{x.title} ↗</b>
                  <strong>{x.volume || "—"}</strong>
                  <small>{x.published}</small>
                </button>
              ))}
          </div>
        )}
      </Card>
      <Card title={t("مقارنة اهتمام البحث", "Compare search interest")}>
        <small>
          {t(
            "صدّر الاهتمام بمرور الوقت من Google Trends للكلمات معًا. حدّد الدولة أعلاه قبل الاستيراد. من 4 تواريخ يومية أو أسبوعية، حتى 10 كلمات. القيم نسبية من 0 إلى 100، وأقل من 1 يُحسب 0.5.",
            "Export interest over time together. Set country above before import. At least 4 daily or weekly dates, up to 10 keywords. Relative index 0–100, <1 treated as 0.5.",
          )}
        </small>
        <input
          type="file"
          accept=".csv"
          onChange={async (e) => {
            const f = e.target.files[0];
            if (f) load(f.size > 600000 ? "" : await f.text());
          }}
        />
        <details>
          <summary>{t("لصق CSV", "Paste CSV")}</summary>
          <textarea
            dir="ltr"
            placeholder={"Day,keyword A,keyword B\n2026-01-01,20,50"}
            value={raw}
            onChange={(e) => R(e.target.value)}
          />
          <button onClick={() => load(raw)}>
            {t("رسم المقارنة", "Plot comparison")}
          </button>
        </details>
        {bad && (
          <p role="alert">
            {t(
              "راجع صيغة التاريخ YYYY-MM-DD والقيم وحجم الملف حتى 600 كيلوبايت.",
              "Check YYYY-MM-DD dates, values and file size up to 600 KB.",
            )}
          </p>
        )}
        {!series && <Save builder="radar" />}
        {series && (
          <>
            <div className="row wrap">
              <span>
                {series.geo} · CSV · {stamp(series.checked)}
              </span>
              {[30, 90, 365].map((x) => (
                <button key={x} aria-pressed={days === x} onClick={() => W(x)}>
                  {x} {t("يوم", "days")}
                </button>
              ))}
            </div>
            <small>
              {t(
                "نقارن متوسط النصف الأخير بالأول داخل الفترة المنتهية بآخر تاريخ في الملف. نستبعد نقطة المنتصف الزائدة. راجع القمم المتكررة لتحديد المواسم.",
                "Last half average vs first half ending on the final date. Odd midpoint omitted. Inspect repeated peaks for seasonal patterns.",
              )}
            </small>
            <select value={pid} onChange={(e) => P(e.target.value)}>
              <option value="">
                {t(
                  "اختر منتجًا لتحديث نمو البحث",
                  "Select product to update growth",
                )}
              </option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <div className="grid8">
              {series.items.map(({ name, points }, i) => {
                const { growth, peak, within, early, recent } = trendStats(
                  points,
                  days,
                );
                const last = within.at(-1)[0],
                  first = within[0][0],
                  span = Date.parse(last) - Date.parse(first);
                return (
                  <article className="tile8" key={i}>
                    <b>{name}</b>
                    <strong dir="ltr">
                      {growth == null ? "—" : fmt(growth) + "%"}
                    </strong>
                    <svg
                      viewBox="0 0 300 106"
                      role="img"
                      aria-label={name}
                      dir="ltr"
                    >
                      <path
                        d="M0 3H300 M0 53H300 M0 103H300"
                        stroke="var(--line)"
                      />
                      <polyline
                        stroke="var(--red)"
                        strokeWidth="2.5"
                        fill="none"
                        points={within
                          .map(
                            ([d, v]) =>
                              (300 * (Date.parse(d) - Date.parse(first))) /
                                (span || 1) +
                              "," +
                              (103 - v),
                          )
                          .join(" ")}
                      />
                    </svg>
                    <small dir="ltr">
                      {first} → {last} · {within.length}
                    </small>
                    <span dir="ltr">
                      {fmt(early)} → {fmt(recent)}
                    </span>
                    <b>
                      {t("الذروة", "Peak")} · {peak[0]} · {peak[1]}
                    </b>
                    <button onClick={() => go("winners", name)}>
                      {t("بحث عن عروض", "Find offers")}
                    </button>
                    {product && growth != null && (
                      <button
                        onClick={() =>
                          patch(c, product, {
                            growth: fmt(growth),
                            trendSource: [
                              name,
                              series.geo,
                              first,
                              last,
                              "CSV",
                            ].join(" · "),
                          })
                        }
                      >
                        {t("استبدال النمو", "Replace growth")} · {product.name}{" "}
                        ({product.growth ?? "—"} → {fmt(growth)}%)
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
            <Save
              builder="radar"
              name={series.geo + " · " + series.items[0].name}
              data={series}
            />
          </>
        )}
      </Card>
    </>
  );
}
function historyOf(p) {
  try {
    const a = JSON.parse(p.watchHistory);
    return Array.isArray(a) ? a : [];
  } catch {
    return [];
  }
}
export async function snapshot(p) {
  const [page, registry] = await Promise.all([
    request("/api/offer", { url: p.url }).catch(() => ({ status: 0 })),
    p.registry
      ? search(p.name)
          .then((x) => x.programs.find((r) => r.slug === p.registry))
          .catch(() => null)
      : null,
  ]);
  const { price, currency, name, status, finalHost, excerpt } = page;
  return {
    price,
    currency,
    name,
    status,
    finalHost,
    excerpt: excerpt?.slice(0, 1400),
    url: p.url,
    at: Date.now(),
    rate: registry?.rate,
    cookie: p.registry ? registry?.cookie : p.cookie,
    fee: p.fee,
    missingRegistry: !!p.registry && !registry,
    missingPrice: !price,
  };
}
function Watch() {
  const c = use(),
    { t, filter, db, go, commit, notify } = c;
  const [busy, B] = state(false),
    [only, O] = state(false);
  const ps = filter("products"),
    watch = ps.filter((p) => p.watch),
    links = filter("links");
  const due = (p) =>
    links.filter((x) => x.product === p.id && x.expiry && x.expiry <= day(7));
  const alerts = watch.filter((p) => p.watchAlert || due(p).length);
  const labels = {
    price: t("السعر", "Price"),
    currency: t("العملة", "Currency"),
    status: t("تعذّر الوصول", "Access error"),
    name: t("العنوان", "Title"),
    rate: t("عمولة الدليل", "Listed rate"),
    fee: t("العمولة المحلية", "Local fee"),
    cookie: t("مدة التتبع", "Cookie"),
    finalHost: t("النطاق", "Host"),
    excerpt: t("نص الصفحة", "Page text"),
    recovered: t("عاد الاتصال", "Recovered"),
  };
  const describe = (keys) => keys.map((k) => labels[k]).join(" · ");
  async function run(items) {
    B(true);
    try {
      const checks = new Map(),
        queue = items.filter((x) => x.url);
      await Promise.all(
        Array.from({ length: 3 }, async () => {
          while (queue.length) {
            const p = queue.shift();
            checks.set(p.id, await snapshot(p));
          }
        }),
      );
      if (checks.size) commit(watchResult(db, checks));
    } finally {
      B(false);
    }
  }
  return (
    <>
      <Card
        title={t("مركز المتابعة", "Watchlist") + " · " + watch.length}
        extra={
          <button
            className="primary"
            disabled={busy || !watch.some((x) => x.url)}
            onClick={() => run(watch)}
          >
            {busy ? "…" : t("فحص الكل", "Check all")}
          </button>
        }
      >
        <small>
          {t(
            "الفحص هنا يدوي وقد يُحتسب زيارة. استخدم صفحة المنتج العامة. أول فحص يسجّل خط الأساس. نحتفظ بآخر 15 فحصًا محليًا. نراجع العمولة ومدة التتبع من OpenAffiliate عند تطابق البرنامج، وإلا تُستخدم التعديلات المحلية للعروض اليدوية.",
            "Manual checks may count as visits. Use public product pages. First check sets a baseline. Last 15 checks stored locally. Rate and cookie from matched OpenAffiliate listings, local edits for manual offers.",
          )}
        </small>
        <div className="row wrap">
          <select
            disabled={busy}
            value=""
            onChange={(e) =>
              patch(
                c,
                ps.find((p) => p.id === e.target.value),
                { watch: true },
              )
            }
          >
            <option value="" disabled>
              {t("إضافة للمتابعة", "Add to watchlist")}
            </option>
            {ps
              .filter((p) => !p.watch)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </select>
          <button aria-pressed={only} onClick={() => O(!only)}>
            {t("التنبيهات", "Alerts")} · {alerts.length}
          </button>
          <button onClick={() => go("autopilot")}>
            {t("جدولة الفحص", "Schedule checks")}
          </button>
          <button onClick={() => go("winners")}>
            {t("استكشف المنتجات", "Explore products")}
          </button>
        </div>
      </Card>
      {!(only ? alerts : watch).length && (
        <Zero>
          {only
            ? t("لا توجد تنبيهات", "No alerts")
            : t(
                "اختار منتجًا من القائمة لبدء المتابعة.",
                "Select an offer above to begin.",
              )}
        </Zero>
      )}
      {(only ? alerts : watch).map((p) => {
        const log = historyOf(p),
          last = log[0],
          exp = due(p);
        const note = [
          describe((p.watchAlert || "").split(",")),
          ...exp.map((x) => x.name + " · " + x.expiry),
        ]
          .filter(Boolean)
          .join(" / ");
        return (
          <Card
            key={p.id}
            title={p.name}
            extra={
              <button
                className="primary"
                disabled={busy || !p.url}
                onClick={() => run([p])}
              >
                {t("فحص الآن", "Check now")}
              </button>
            }
          >
            <small dir="auto">
              {p.url ||
                t(
                  "أضف رابط HTTPS من تفاصيل المنتج",
                  "Add an HTTPS URL in product details",
                )}
            </small>
            {last && (
              <>
                <b>
                  {stamp(last.at)} · HTTP {last.status || "—"} ·{" "}
                  {last.finalHost}
                </b>
                <div>
                  {t("آخر قيم معروفة", "Last known")} · {labels.price}{" "}
                  {last.price || "—"} {last.currency} ·{" "}
                  {p.registry ? labels.rate : labels.fee}{" "}
                  {p.registry ? last.rate || "—" : (last.fee ?? "—")} ·{" "}
                  {labels.cookie} {last.cookie ?? "—"} d
                </div>
                <small>
                  {last.missingPrice &&
                    t(
                      "السعر غير متاح في هذا الفحص. ",
                      "Price unavailable this check. ",
                    )}
                  {last.missingRegistry &&
                    t("تعذّر تأكيد شروط الدليل.", "Listing unconfirmed.")}
                </small>
              </>
            )}
            {exp.map((x) => (
              <b className="accent" key={x.id}>
                {x.name} ·{" "}
                {x.expiry < day()
                  ? t("انتهى", "Expired")
                  : t("ينتهي قريبًا", "Expiring")}{" "}
                · {x.expiry}
              </b>
            ))}
            {p.watchAlert && (
              <b className="accent">{describe(p.watchAlert.split(","))}</b>
            )}
            <div className="row wrap">
              {note && (
                <button
                  disabled={busy}
                  onClick={() => {
                    const next = taskFor(
                      db,
                      p,
                      t("مراجعة العرض", "Review offer") + " · " + p.name,
                      note,
                    );
                    if (next) commit(next);
                    else notify(t("المهمة موجودة", "Already scheduled"));
                  }}
                >
                  {t("إنشاء مهمة", "Create task")}
                </button>
              )}
              {p.watchAlert && (
                <button
                  disabled={busy}
                  onClick={() => patch(c, p, { watchAlert: "" })}
                >
                  {t("تمت المراجعة", "Acknowledge")}
                </button>
              )}
              <button onClick={() => go("intel", p.id)}>
                {t("تفاصيل المنتج", "Product details")}
              </button>
              <button
                onClick={() => go("winners", p.category || p.niche || "")}
              >
                {t("بحث عن بديل", "Find alternatives")}
              </button>
              <button
                disabled={busy}
                onClick={() => patch(c, p, { watch: false })}
              >
                {t("إيقاف المتابعة", "Unwatch")}
              </button>
            </div>
            {!!log.length && (
              <details>
                <summary>
                  {t("سجل الفحص", "History")} ({log.length})
                </summary>
                {log.map((x, i) => (
                  <div key={i} className="evidence8">
                    <small>
                      {stamp(x.at)} · {x.status || "—"}
                    </small>
                    <span>
                      {x.price || "—"} {x.currency} · {x.rate || x.fee || "—"} ·{" "}
                      {x.cookie ?? "—"} d · {describe(x.changes)}
                      {x.changes
                        .filter(
                          (k) =>
                            !["excerpt", "status", "recovered"].includes(k) &&
                            log[i + 1],
                        )
                        .map((k) => (
                          <b key={k} dir="ltr">
                            {" "}
                            ({log[i + 1][k]} → {x[k]})
                          </b>
                        ))}
                    </span>
                  </div>
                ))}
              </details>
            )}
          </Card>
        );
      })}
    </>
  );
}
