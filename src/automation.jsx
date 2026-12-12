import React, { useState } from "react";
import {
  Rocket,
  Search,
  Radio,
  Workflow,
  CalendarClock,
  PanelsTopLeft,
  GalleryHorizontalEnd,
  FileChartColumn,
  ArrowUpRight,
  Check,
  RefreshCw,
  Clipboard,
  AlertCircle,
} from "lucide-react";
import { Card, use, Zero, cash } from "./ui";
import { copy } from "./manage";
import { classify } from "./engine";
import { uid, day, track } from "./model";
import {
  drafts,
  issue,
  buildRun,
  saveRun,
  parseCreative,
  promptFor,
  alerts,
} from "./flows";
export function Shortcuts({ home = false }) {
  const { go, t, title, filter, db, commit } = use();
  const flags = home
    ? alerts(
        {
          products: filter("products"),
          links: filter("links"),
          tasks: db.tasks,
          records: filter("records"),
        },
        t,
      )
    : [];
  return (
    <>
      <div className="launchbar">
        <div>
          <strong>
            <Workflow size={19} />
            {t("من العرض لنتائج الحملة", "From offer to results")}
          </strong>
          <small>
            {t(
              "جهّز أسبوع محتوى وروابطه ومهامه دفعة واحدة",
              "Prepare a week of posts, links and tasks in one pass",
            )}
          </small>
        </div>
        <div className="row wrap">
          {[
            ["market", Radio],
            ["launch", Rocket],
            ["queue", CalendarClock],
            ["pages", PanelsTopLeft],
            ["slides", GalleryHorizontalEnd],
            ["report", FileChartColumn],
          ].map(([k, I]) => (
            <button
              key={k}
              onClick={() => go(k)}
              className={k === "launch" ? "primary" : ""}
            >
              <I size={15} />
              {title(k)}
            </button>
          ))}
        </div>
      </div>
      {!!flags.length && (
        <Card
          title={
            t("تنبيهات تلقائية", "Automatic alerts") + " · " + flags.length
          }
        >
          <div className="stack">
            {flags.slice(0, 5).map((f) => (
              <div key={f.key} className="row wrap spread">
                <span>
                  <AlertCircle size={14} /> {f.name} · {f.notes}
                </span>
                <button
                  onClick={() =>
                    commit({
                      ...db,
                      tasks: [
                        {
                          id: uid(),
                          project: f.project,
                          name: f.name,
                          rule: f.key,
                          notes: f.notes,
                          date: day(),
                          priority: "high",
                          minutes: 20,
                          done: false,
                        },
                        ...db.tasks,
                      ],
                    })
                  }
                >
                  {t("أضف لمهام اليوم", "Add to today")}
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}
    </>
  );
}
export function Market() {
  const { t, filter, go, commit, db, notify, edit } = use(),
    [q, set] = useState(""),
    [verified, check] = useState(false),
    [sort, order] = useState("relevance"),
    [result, show] = useState(null),
    [project, pick] = useState(filter("projects")[0]?.id || ""),
    [loading, busy] = useState(false),
    [error, fail] = useState("");
  async function search(offset = 0, term = q) {
    window.scrollTo(0, 0);
    busy(true);
    fail("");
    show(null);
    try {
      const res = await fetch(
        "/api/programs?" +
          new URLSearchParams({ q: term.trim(), verified, sort, offset }),
      );
      if (!res.ok) throw Error();
      show({ ...(await res.json()), offset });
    } catch {
      fail(
        t(
          "تعذر الوصول إلى الدليل. أعد المحاولة أو استخدم استيراد CSV.",
          "Registry unavailable. Retry or import a CSV.",
        ),
      );
    } finally {
      busy(false);
    }
  }
  function save(item) {
    const existing = db.products.find(
      (p) =>
        p.project === project &&
        (p.registry === item.slug ||
          p.name.toLowerCase() === item.name.toLowerCase()),
    );
    if (existing) return go("launch", existing.id);
    const projectId = project || uid(),
      id = uid();
    const p = {
      id,
      project: projectId,
      registry: item.slug,
      name: item.name,
      network: "OpenAffiliate · " + item.type,
      url: item.url,
      price: 0,
      fee: 0,
      cvr: 0,
      demand: 3,
      competition: 3,
      cookie: item.cookie ?? 0,
      notes: [item.notes, item.rate, item.duration, item.conditions, item.page]
        .filter(Boolean)
        .join("\n"),
      status: "active",
    };
    if (
      commit({
        ...db,
        projects: project
          ? db.projects
          : [
              ...db.projects,
              {
                id: projectId,
                name: t("فرص جديدة", "New opportunities"),
                channel: "Facebook",
                status: "active",
                goal: 0,
              },
            ],
        products: [p, ...db.products],
      })
    )
      go("launch", id);
  }
  return (
    <>
      <Card
        title={t("دليل برامج الأفلييت", "Affiliate program directory")}
        extra={
          <button onClick={() => go("find")}>
            CSV · {t("عروضي", "My offers")}
          </button>
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            search();
          }}
        >
          <fieldset className="row wrap" disabled={loading}>
            <input
              className="grow"
              maxLength={90}
              style={{ minWidth: "min(245px,100%)" }}
              value={q}
              onChange={(e) => {
                set(e.target.value);
                show(null);
              }}
              placeholder={t(
                "كلمة بالإنجليزية أو اسم شركة…",
                "Company or keyword…",
              )}
            />
            <select
              aria-label={t("الترتيب", "Sort")}
              value={sort}
              onChange={(e) => {
                order(e.target.value);
                show(null);
              }}
            >
              <option value="relevance">{t("الأقرب", "Relevance")}</option>
              <option value="newest">{t("الأحدث", "Newest")}</option>
              <option value="commission_desc">
                {t("حسب العمولة", "Commission")}
              </option>
            </select>
            <button
              type="button"
              aria-pressed={verified}
              onClick={() => {
                check(!verified);
                show(null);
              }}
            >
              {verified && <Check size={15} />}
              {t("الموثّق فقط", "Verified only")}
            </button>
            <button className="primary">
              <Search size={16} />
              {loading
                ? t("جارٍ البحث…", "Searching…")
                : t("بحث مباشر", "Search live")}
            </button>
          </fieldset>
        </form>
        <div className="row wrap" style={{ marginTop: 12 }}>
          {["Video", "AI", "Email", "Hosting", "Design", "SEO"].map((w) => (
            <button
              disabled={loading}
              key={w}
              onClick={() => {
                set(w);
                search(0, w);
              }}
            >
              {w}
            </button>
          ))}
        </div>
        <p>
          {t(
            "البحث يرسل الكلمة إلى OpenAffiliate. راجع شروط البرنامج قبل الترويج. النسبة أو العمولة المتكررة لا تتحول تلقائيًا لمبلغ بالدولار.",
            "Search sends the keyword to OpenAffiliate. Verify terms before promotion. Rates and recurring amounts are not converted into a USD payout.",
          )}
        </p>
        {error && <strong role="alert">{error}</strong>}
      </Card>
      {result && (
        <>
          <div className="row wrap spread">
            <div className="row wrap">
              <b>
                {t("نتائج الدليل", "Directory results")} ·{" "}
                <bdi>{result.total}</bdi>
              </b>
              <small>
                {t("آخر تحديث", "Updated")} ·{" "}
                <bdi>{new Date(result.checked).toLocaleString()}</bdi>
              </small>
            </div>
            {project ? (
              <select
                aria-label={t("حفظ في", "Save to")}
                value={project}
                onChange={(e) => pick(e.target.value)}
              >
                {filter("projects").map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            ) : (
              <small>
                {t(
                  "سيتم إنشاء مشروع «فرص جديدة» عند الحفظ.",
                  "Saving creates a New opportunities project.",
                )}
              </small>
            )}
          </div>
          <div className="cards">
            {result.programs.map((x) => (
              <Card
                key={x.slug}
                cls="offerhit"
                title={x.name}
                extra={
                  <small>
                    {x.verified
                      ? t("✓ موثّق بالدليل", "✓ Registry verified")
                      : t("غير مؤكّد", "Unverified")}
                  </small>
                }
              >
                <strong dir="auto">{x.rate || "—"}</strong>
                <small>
                  {[x.type, x.duration, x.category].filter(Boolean).join(" · ")}
                </small>
                <p dir="auto">{x.notes}</p>
                <p dir="auto">{x.conditions}</p>
                <small>
                  {t("مدة التتبع بالأيام", "Cookie days")} · {x.cookie ?? "—"}
                </small>
                <div className="row wrap spread">
                  <a href={x.page} target="_blank" rel="noopener noreferrer">
                    {t("شروط البرنامج", "Program terms")} ↗
                  </a>
                  <button onClick={() => save(x)}>
                    {db.products.some(
                      (p) =>
                        p.project === project &&
                        (p.registry === x.slug ||
                          p.name.toLowerCase() === x.name.toLowerCase()),
                    )
                      ? t("فتح المنتج", "Open product")
                      : t("حفظ وبدء حملة", "Save & start")}
                  </button>
                </div>
              </Card>
            ))}
          </div>
          {!result.programs.length && (
            <Zero>
              {t(
                "جرّب كلمة أعم بالإنجليزية أو ألغِ فلتر التوثيق.",
                "Try a broader keyword or remove the verified filter.",
              )}
            </Zero>
          )}
          <div className="row">
            <button
              disabled={!result.offset}
              onClick={() => search(result.offset - 12)}
            >
              {t("السابق", "Previous")}
            </button>
            {result.offset / 12 + 1}
            <button
              disabled={result.offset + 12 >= result.total}
              onClick={() => search(result.offset + 12)}
            >
              {t("التالي", "Next")}
            </button>
          </div>
        </>
      )}
    </>
  );
}
export function Launch() {
  const ctx = use(),
    { t, ar, focus, filter, go, edit, notify, commit, db, l } = ctx;
  const products = filter("products");
  function init(p) {
    if (!p) return null;
    const x = classify(p.name + " " + (p.notes || "")),
      idx = ar ? 0 : 1;
    return {
      id: p.id,
      name: p.name,
      project: p.project,
      audience: p.audience || x[1][idx],
      problem: p.problem || x[2][idx],
      benefit: p.benefit || "",
      channel: "Facebook",
      url: db.links.find((r) => r.product === p.id)?.url || "",
      param: "",
      utm: false,
      start: day(1),
      time: "18:00",
      count: 7,
      gap: 1,
    };
  }
  const [v, set] = useState(() =>
      init(products.find((p) => p.id === focus) || products[0]),
    ),
    [run, preview] = useState(null),
    [draftLang, lang] = useState(ar),
    [key, token] = useState(""),
    [raw, paste] = useState(""),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  if (!v)
    return (
      <Zero
        action={
          <div className="row wrap">
            <button onClick={() => go("market")}>
              {t("بحث مباشر", "Search live")}
            </button>
            <button onClick={() => edit("products")}>
              {t("أضف منتجًا", "Add product")}
            </button>
          </div>
        }
      >
        {t(
          "اختار عرض من دليل البرامج أو أضف منتجك.",
          "Find a program or add your product.",
        )}
      </Zero>
    );
  const product = products.find((p) => p.id === v.id);
  const change = (k, value) => {
    set({ ...v, [k]: value });
    preview(null);
    fail("");
  };
  function prepare(input = "") {
    try {
      const base = drafts(v, ar),
        posts = input ? parseCreative(input, base) : base;
      preview(buildRun(v, posts, ar));
      lang(ar);
      fail("");
    } catch {
      fail(
        t(
          "راجع صيغة JSON وعدد المنشورات. احتفظ بالمفاتيح المطلوبة ولا تضف روابط.",
          "Check the JSON, number of posts and keys. Omit URLs.",
        ),
      );
    }
  }
  async function generate() {
    wait(true);
    fail("");
    try {
      const res = await fetch("/api/advisor", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + key.trim(),
        },
        body: JSON.stringify({
          question:
            "Generate the social posts described in the task. JSON only. Disclosures and links are added after validation.",
          summary: JSON.parse(promptFor(v, ar)),
          lang: ar ? "ar" : "en",
          creative: true,
        }),
      });
      if (!res.ok) throw Error();
      const data = await res.json();
      if (!data.answer) throw Error();
      paste(data.answer);
      prepare(data.answer);
    } catch {
      fail(
        t(
          "تعذر التوليد. راجع مفتاح البوابة والرصيد أو استخدم المسودات المحلية.",
          "Generation failed. Check your Gateway key and credit or use local drafts.",
        ),
      );
    } finally {
      wait(false);
      token("");
    }
  }
  const err = issue(v),
    details = {
      fields: t(
        "أكمل الجمهور والمشكلة وميزة مؤكدة للمنتج.",
        "Complete the audience, problem and verified feature.",
      ),
      url: t(
        "أدخل رابط العمولة الشخصي بصيغة HTTPS.",
        "Enter your personal HTTPS affiliate link.",
      ),
      date: t("راجع التاريخ والوقت.", "Check date and time."),
      overwrite: t(
        "الرابط يحتوي بالفعل على حقل تتبع مختار. غيّر الاختيار لحماية الرابط.",
        "The selected tracking parameter already exists. Change the selection to preserve your link.",
      ),
    };
  function save() {
    try {
      const next = saveRun(db, run);
      next.products = db.products.map((p) =>
        p.id === v.id
          ? {
              ...p,
              audience: v.audience,
              problem: v.problem,
              benefit: v.benefit,
            }
          : p,
      );
      if (commit(next)) go("queue", run.plans[0].id);
    } catch {
      notify(
        t(
          "يوجد منشور لنفس المنتج في نفس الموعد أو معرّف مستخدم. عدّل البداية وأعد المعاينة.",
          "Post time or tracking ID already in use. Change start and preview again.",
        ),
      );
    }
  }
  return (
    <div className="two equal flow">
      <Card
        title={t("١  ·  تفاصيل الحملة", "01  ·  Campaign brief")}
        extra={
          <button onClick={() => go("market")}>
            {t("بحث مباشر", "Search live")}
          </button>
        }
      >
        <fieldset disabled={busy}>
          <label>
            {l("product")}
            <select
              value={v.id}
              onChange={(e) => {
                set(init(products.find((p) => p.id === e.target.value)));
                preview(null);
                paste("");
                fail("");
              }}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {db.projects.find((x) => x.id === p.project)?.name}
                </option>
              ))}
            </select>
          </label>
          {product.notes && (
            <details>
              <summary>{t("بيانات العرض", "Offer details")}</summary>
              <p dir="auto" style={{ whiteSpace: "pre-line" }}>
                {product.notes}
              </p>
            </details>
          )}
          <div className="fields">
            {["audience", "problem", "benefit", "url"].map((k) => (
              <label
                className={["benefit", "url"].includes(k) ? "full" : ""}
                key={k}
              >
                {k === "url"
                  ? t("رابط العمولة الخاص بك", "Your affiliate URL")
                  : l(k)}
                <input
                  name={k}
                  maxLength={k === "url" ? 2000 : 240}
                  dir="auto"
                  placeholder={
                    k === "url"
                      ? "https://…"
                      : k === "benefit"
                        ? t("مثال · تحويل النص لفيديو", "e.g. text to video")
                        : ""
                  }
                  value={v[k]}
                  onChange={(e) => change(k, e.target.value)}
                />
              </label>
            ))}
          </div>
          <div className="toolfields">
            <label>
              {l("channel")}
              <select
                value={v.channel}
                onChange={(e) => change("channel", e.target.value)}
              >
                {[
                  "Facebook",
                  "Instagram",
                  "Pinterest",
                  "TikTok",
                  "YouTube",
                  "Website",
                ].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label>
              Sub ID
              <select
                value={v.param}
                onChange={(e) => change("param", e.target.value)}
              >
                <option value="">
                  {t("احتفظ بالرابط كما هو", "No Sub ID")}
                </option>
                {["clickref", "tid", "subid", "subId1", "aff_sub", "sid"].map(
                  (k) => (
                    <option key={k}>{k}</option>
                  ),
                )}
              </select>
            </label>
            <label>
              {t("أول يوم", "Start date")}
              <input
                type="date"
                value={v.start}
                onChange={(e) => change("start", e.target.value)}
              />
            </label>
            <label>
              {t("التوقيت المحلي", "Local time")}
              <input
                type="time"
                value={v.time}
                onChange={(e) => change("time", e.target.value)}
              />
            </label>
            <label>
              {t("عدد المنشورات", "Posts")}
              <select
                value={v.count}
                onChange={(e) => change("count", +e.target.value)}
              >
                {[1, 3, 5, 7].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <label>
              {t("الأيام بين المنشورات", "Days between posts")}
              <select
                value={v.gap}
                onChange={(e) => change("gap", +e.target.value)}
              >
                {[1, 2, 3, 7].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          </div>
          <button aria-pressed={v.utm} onClick={() => change("utm", !v.utm)}>
            {v.utm ? "✓ " : ""}
            {t("إضافة وسوم UTM", "Add UTM tags")}
          </button>
          <p>
            {t(
              "راجع الجمهور والمشكلة المقترحين. استخدم حقول التتبع فقط لو شبكتك بتسمح بيها. اختار clickref مع Awin.",
              "Check suggested audience and problem. Only add permitted parameters. Use clickref for Awin.",
            )}
          </p>
          {err && <p role="status">{details[err]}</p>}
          <button
            className="primary"
            disabled={!!err}
            onClick={() => prepare()}
          >
            <Rocket size={16} />
            {t("معاينة الحملة", "Preview campaign")}
          </button>
          <details>
            <summary>
              {t(
                "كتابة بالذكاء الاصطناعي أو استيراد نصوص",
                "AI copy or import captions",
              )}
            </summary>
            <div className="stack">
              <p>
                {t(
                  "انسخ الطلب لأي مساعد والصق مصفوفة JSON، أو استخدم مفتاح Vercel AI Gateway. تُرسل بيانات الملخص بدون رابطك عبر خادم التطبيق وقد تُخصم تكلفة من رصيدك. المفتاح لا يُحفظ.",
                  "Copy the prompt and paste a JSON array, or use a Vercel AI Gateway key. Brief details excluding your URL pass through the app server and may incur provider charges. Keys are not saved.",
                )}
              </p>
              <button
                onClick={() => copy(promptFor(v, ar), ctx)}
                disabled={!!err}
              >
                {t("نسخ الطلب", "Copy prompt")}
              </button>
              <textarea
                dir="auto"
                placeholder="JSON"
                rows={4}
                value={raw}
                onChange={(e) => paste(e.target.value)}
              />
              <button
                disabled={!!err || !raw.trim()}
                onClick={() => prepare(raw)}
              >
                {t("تطبيق النصوص", "Apply copy")}
              </button>
              <input
                type="password"
                autoComplete="off"
                placeholder="Vercel AI Gateway key"
                value={key}
                onChange={(e) => token(e.target.value)}
              />
              <button disabled={!!err || !key.trim()} onClick={generate}>
                {t("توليد بالمفتاح", "Generate with key")}
              </button>
            </div>
          </details>
        </fieldset>
        {busy && <p>{t("جارٍ الكتابة…", "Writing…")}</p>}
        {error && <p role="alert">{error}</p>}
      </Card>
      <Card
        title={t("٢  ·  مراجعة وجدولة داخلية", "02  ·  Review and plan")}
        extra={
          <small>
            {v.channel} · {v.count}
          </small>
        }
      >
        {!run ? (
          <>
            <div className="runempty">
              <CalendarClock size={36} />
              <h2>{t("الجدول المقترح", "Proposed schedule")}</h2>
              <p>
                {t(
                  "راجع وعدّل النصوص قبل الحفظ. الحفظ يحدّث تفاصيل المنتج ويضيف خطة ومسودات وروابط ومهام محلية. النشر الخارجي له خطوة منفصلة.",
                  "Review the copy before saving. Saving updates product details and adds a plan, drafts, links and tasks locally. External publishing is separate.",
                )}
              </p>
            </div>
            {!["date"].includes(err) &&
              drafts(v, ar).map((p, i) => (
                <div key={i} className="slot">
                  <small>0{i + 1}</small>
                  <strong>{p.angle}</strong>
                  <small dir="ltr">
                    {p.date} · {p.time}
                  </small>
                </div>
              ))}
          </>
        ) : (
          <>
            <p className="row wrap">
              <span>
                {t("المسودات", "Drafts")} · {run.content.length}
              </span>
              <span>
                {t("الروابط", "Links")} · {run.links.length}
              </span>
              <span>
                {t("المهام", "Tasks")} · {run.tasks.length}
              </span>
              <bdi>{draftLang ? "AR" : "EN"}</bdi>
            </p>
            {run.content.map((c, i) => (
              <details open={i === 0} key={c.id}>
                <summary>
                  {c.date} · {c.angle}
                </summary>
                <textarea
                  dir="auto"
                  rows={8}
                  value={c.notes}
                  onChange={(e) =>
                    preview({
                      ...run,
                      content: run.content.map((r) =>
                        r === c
                          ? {
                              ...c,
                              notes: e.target.value,
                              hook: e.target.value.trim().split("\n")[0],
                              name: e.target.value
                                .trim()
                                .split("\n")[0]
                                .slice(0, 120),
                            }
                          : r,
                      ),
                    })
                  }
                />
                <small dir="ltr">{track(run.links[i])}</small>
              </details>
            ))}
            <button
              className="primary"
              disabled={busy || run.content.some((c) => !c.notes.trim())}
              onClick={save}
            >
              <Check size={16} />
              {t(
                "حفظ الحملة وفتح قائمة النشر",
                "Save and open publishing queue",
              )}
            </button>
          </>
        )}
      </Card>
    </div>
  );
}
