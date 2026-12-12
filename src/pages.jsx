import React, { useState, useMemo } from "react";
import { use, Card } from "./ui";
import { uid, track, day } from "./model";
import { copy, download } from "./manage";
import { themes, publicData, ready, pack, landing } from "./landing";
import {
  Smartphone,
  Monitor,
  Copy,
  Download,
  Save,
  Link2,
  ExternalLink,
} from "lucide-react";
import QRCode from "qrcode";

export function Palette({ theme, change }) {
  const { t } = use();
  return (
    <div className="row wrap palettes">
      {Object.keys(themes).map((key, i) => (
        <button
          key={key}
          aria-pressed={theme === key}
          onClick={() => change(key)}
        >
          <i style={{ background: themes[key][0] }} />
          {t(
            ["داكن", "ورقي", "بحري", "أخضر"][i],
            ["Dark", "Paper", "Ocean", "Forest"][i],
          )}
        </button>
      ))}
    </div>
  );
}
export function Drafts({ tool, data, load, name, project }) {
  const { t, db, commit, edit, filter, focus, notify } = use();
  const items = filter("assets").filter((a) => a.builder === tool);
  const [id, pick] = useState(items.find((x) => x.id === focus)?.id || "");
  const item = items.find((x) => x.id === id);
  function save(asNew) {
    if (!project) return edit("projects");
    if (!name.trim())
      return notify(t("أضف عنوانًا للحفظ", "Add a title before saving"));
    const key = asNew || !item ? uid() : id;
    const next = {
      id: key,
      project,
      name: name.slice(0, 100),
      kind: "file",
      builder: tool,
      design: JSON.stringify(data),
      tags: tool,
      notes: t("تصميم محفوظ", "Saved design") + " · " + day(),
    };
    if (
      commit({
        ...db,
        assets: [next, ...db.assets.filter((x) => x.id !== key)],
      })
    )
      pick(key);
  }
  return (
    <div className="row wrap spread">
      <select
        aria-label={t("التصاميم المحفوظة", "Saved designs")}
        value={item?.id || ""}
        onChange={(e) => {
          const v = e.target.value;
          if (v)
            try {
              load(JSON.parse(items.find((x) => x.id === v).design));
            } catch {
              return notify(t("تعذر فتح التصميم", "Cannot open design"));
            }
          pick(v);
        }}
      >
        <option value="">{t("نسخة غير محفوظة", "Unsaved copy")}</option>
        {items.map((x) => (
          <option key={x.id} value={x.id}>
            {x.name}
          </option>
        ))}
      </select>
      <div className="row wrap">
        <button onClick={() => save(false)}>
          <Save size={16} />
          {!project
            ? t("إنشاء مشروع للحفظ", "Create project to save")
            : item
              ? t("حفظ التعديل", "Save changes")
              : t("حفظ التصميم", "Save design")}
        </button>
        {item && (
          <button onClick={() => save(true)}>
            {t("حفظ نسخة", "Save copy")}
          </button>
        )}
      </div>
    </div>
  );
}
export function initialDesign(ctx, tool, init) {
  try {
    const saved = ctx
      .filter("assets")
      .find((x) => x.builder === tool && x.id === ctx.focus);
    if (saved) return JSON.parse(saved.design);
  } catch {}
  return init();
}
export function Pages() {
  const ctx = use(),
    { ar, t, filter, focus, notify } = ctx,
    products = filter("products"),
    links = filter("links"),
    projects = filter("projects");
  const current = products.find((p) => p.id === focus) || products[0];
  function offer(p) {
    const link =
      p &&
      links.find(
        (l) => l.product === p?.id && (!l.expiry || l.expiry >= day()),
      );
    return {
      id: p?.id || "",
      name: p?.name || "",
      benefit: p?.benefit || "",
      fit: p?.audience || "",
      url: link ? track(link) : "",
    };
  }
  const [v, set] = useState(() =>
    initialDesign(ctx, "pages", () => ({
      ar,
      kind: "product",
      theme: "red",
      brand:
        projects.find((x) => x.id === current?.project)?.name ||
        t("دليل الاختيار", "Buying guide"),
      headline: t(
        "هل ده الاختيار الأنسب ليك؟",
        "Is this the right choice for you?",
      ),
      intro: t(
        "حدّد أول استخدام يهمك، وراجع الميزة الأساسية وشروط العرض قبل ما تقرر.",
        "Start with your use case, then check the key feature and the offer terms.",
      ),
      cta: t("شوف تفاصيل العرض", "View offer"),
      offers: [offer(current), offer(products.find((p) => p !== current))],
      questions: [
        {
          q: t("إيه أولويتك؟", "What matters most?"),
          a: t("سهولة البداية", "Ease of use"),
          b: t("خيارات أكتر", "More options"),
        },
        {
          q: t("هتستخدمه قد إيه؟", "How often will you use it?"),
          a: t("من وقت للتاني", "Occasionally"),
          b: t("بشكل يومي", "Daily"),
        },
        {
          q: t("بتختار بناءً على إيه؟", "What drives your decision?"),
          a: t("توفير التكلفة", "Lower cost"),
          b: t("إمكانيات متقدمة", "Advanced features"),
        },
      ],
    })),
  );
  const [mobile, toggle] = useState(false),
    [share, show] = useState(null),
    [wide, expand] = useState(false);
  const x = useMemo(() => publicData(v), [v]),
    html = useMemo(() => landing(x), [x]),
    ok = ready(x);
  const change = (k, z) => {
    set({ ...v, [k]: z });
    show(null);
  };
  const field = (obj, k, title, update, max = 300, area = false) => {
    const Input = area ? "textarea" : "input";
    return (
      <label>
        {title}
        <Input
          dir="auto"
          name={k}
          rows={3}
          maxLength={max}
          value={obj[k]}
          onChange={(e) => update(k, e.target.value)}
        />
      </label>
    );
  };
  async function publish() {
    try {
      const url = location.origin + "/p.html#" + (await pack(x));
      let qr = "";
      try {
        qr = await QRCode.toDataURL(url, {
          width: 420,
          margin: 3,
          errorCorrectionLevel: "L",
        });
      } catch {}
      show({ url, qr, x });
    } catch {
      notify(
        t(
          "تعذر إنشاء الرابط. جرّب تنزيل HTML.",
          "Unable to create a link. Try the HTML download.",
        ),
      );
    }
  }
  const project =
    products.find((p) => p.id === v.offers[0].id)?.project || projects[0]?.id;
  return (
    <>
      <Drafts
        tool="pages"
        data={v}
        project={project}
        name={v.headline}
        load={(data) => {
          set(data);
          show(null);
        }}
      />
      <div className={"workdesk " + (wide ? "expanded" : "")}>
        <Card cls="deskform" title={t("نوع الصفحة", "Page format")}>
          <div className="row wrap">
            {["product", "compare", "quiz"].map((key, i) => (
              <button
                key={key}
                className={v.kind === key ? "primary" : ""}
                onClick={() => change("kind", key)}
              >
                {t(
                  ["منتج واحد", "مقارنة", "اختبار"][i],
                  ["Product", "Comparison", "Quiz"][i],
                )}
              </button>
            ))}
          </div>
          <Palette theme={v.theme} change={(k) => change("theme", k)} />
          <div className="fields">
            {field(v, "brand", t("اسم الناشر", "Publisher"), change, 60)}
            <label>
              {t("اتجاه الصفحة والإفصاح", "Direction & disclosure")}
              <select
                value={v.ar ? "ar" : "en"}
                onChange={(e) => change("ar", e.target.value === "ar")}
              >
                <option value="ar">العربية</option>
                <option value="en">English</option>
              </select>
            </label>
          </div>
          {field(v, "headline", t("العنوان الرئيسي", "Headline"), change, 160)}
          {field(v, "intro", t("المقدمة", "Introduction"), change, 300, true)}
          {field(v, "cta", t("زر الانتقال", "Button"), change, 64)}
          {x.offers.map((_, i) => {
            const o = v.offers[i],
              update = (k, z) =>
                change(
                  "offers",
                  v.offers.map((old, j) =>
                    j === i
                      ? k === "id"
                        ? offer(products.find((p) => p.id === z))
                        : { ...old, [k]: z }
                      : old,
                  ),
                );
            return (
              <details key={i} open={i === 0}>
                <summary>
                  {i + 1} · {o.name || t("بيانات العرض", "Offer details")}
                </summary>
                <label>
                  {t("استيراد منتج", "Import product")}
                  <select
                    value={o.id}
                    onChange={(e) => update("id", e.target.value)}
                  >
                    <option value="">{t("إدخال يدوي", "Manual entry")}</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                {field(o, "name", t("اسم المنتج", "Product name"), update, 110)}
                {field(
                  o,
                  "benefit",
                  t("ميزة مؤكدة", "Verified benefit"),
                  update,
                  300,
                  true,
                )}
                {field(o, "fit", t("مناسب لمين؟", "Best for"), update, 180)}
                {links.some((l) => l.product === o.id) && (
                  <label>
                    {t("روابط المنشورات", "Post links")}
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) update("url", e.target.value);
                      }}
                    >
                      <option value="">
                        {t("اختر رابط تتبع", "Select tracking link")}
                      </option>
                      {links
                        .filter(
                          (l) =>
                            l.product === o.id &&
                            (!l.expiry || l.expiry >= day()),
                        )
                        .map((l) => (
                          <option key={l.id} value={track(l)}>
                            {l.name}
                          </option>
                        ))}
                    </select>
                  </label>
                )}
                {field(
                  o,
                  "url",
                  t("رابط العمولة HTTPS", "HTTPS affiliate link"),
                  update,
                  2100,
                )}
              </details>
            );
          })}
          {v.kind === "compare" && (
            <button
              onClick={() =>
                change(
                  "offers",
                  v.offers.length === 3
                    ? v.offers.slice(0, 2)
                    : [...v.offers, offer()],
                )
              }
            >
              {v.offers.length === 3
                ? t("حذف العرض الثالث", "Remove third offer")
                : t("إضافة عرض ثالث", "Add a third offer")}
            </button>
          )}
          {v.kind === "quiz" && (
            <>
              <p>
                {t(
                  "كل إجابة أولى تحسب للعرض الأول والثانية للثاني. يظهر العرض الحاصل على صوتين أو أكثر. عدّل الأسئلة بما يناسب العرضين.",
                  "First answers vote for offer 1, second answers for offer 2. Two votes win. Match the questions to your offers.",
                )}
              </p>
              {v.questions.map((q, i) => (
                <details key={i}>
                  <summary>
                    {i + 1} · {q.q}
                  </summary>
                  {["q", "a", "b"].map((k, j) => (
                    <div key={k}>
                      {field(
                        q,
                        k,
                        t(
                          ["السؤال", "للعرض الأول", "للعرض الثاني"][j],
                          ["Question", "For offer 1", "For offer 2"][j],
                        ),
                        (key, z) =>
                          change(
                            "questions",
                            v.questions.map((r, n) =>
                              i === n ? { ...r, [key]: z } : r,
                            ),
                          ),
                        j ? 90 : 130,
                      )}
                    </div>
                  ))}
                </details>
              ))}
            </>
          )}
        </Card>
        <div className="stack stick">
          <Card
            title={t("معاينة تفاعلية", "Interactive preview")}
            extra={
              <div className="row wrap">
                <button onClick={() => toggle(!mobile)}>
                  {mobile ? <Monitor size={16} /> : <Smartphone size={16} />}
                  {mobile ? t("كمبيوتر", "Desktop") : t("موبايل", "Mobile")}
                </button>
                <button onClick={() => expand(!wide)}>
                  {wide ? t("تحرير", "Edit") : t("توسيع", "Expand")}
                </button>
              </div>
            }
          >
            <iframe
              className={"sheetpreview " + (mobile ? "phone" : "")}
              title="Preview"
              sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
              srcDoc={html}
            />
            <div className="row wrap">
              <button className="primary" disabled={!ok} onClick={publish}>
                <Link2 size={16} />
                {t("إنشاء رابط مشاركة", "Create share link")}
              </button>
              <button
                disabled={!ok}
                onClick={() =>
                  download("index.html", html, "text/html;charset=utf-8")
                }
              >
                <Download size={16} />
                HTML
              </button>
            </div>
            {!ok && (
              <p role="status">
                {t(
                  "أكمل بيانات الناشر والعنوان والزر واسم وميزة ورابط كل عرض والأسئلة إن وجدت.",
                  "Complete publisher, headline, button, names, benefits, URLs and any questions.",
                )}
              </p>
            )}
            <p>
              {t(
                "الرابط يحمل نسخة ثابتة من بيانات الصفحة المعروضة، متاحة لكل من لديه الرابط. لا تضع أسرارًا. التعديلات تحتاج رابطًا جديدًا ولا تلغي الرابط السابق. لا نجمع إجابات الزوار.",
                "Anyone with this link can read the embedded page. Do not include secrets. Edits require a new link and do not revoke old links. Visitor answers are not collected.",
              )}
            </p>
            {share?.x === x && (
              <div className="row wrap">
                <input
                  className="grow"
                  readOnly
                  dir="ltr"
                  value={share.url}
                  onFocus={(e) => e.target.select()}
                />
                <button onClick={() => copy(share.url, ctx)}>
                  <Copy size={16} />
                  {t("نسخ", "Copy")}
                </button>
                <a
                  className="btn"
                  target="_blank"
                  rel="noreferrer"
                  href={share.url}
                >
                  <ExternalLink size={16} />
                  {t("فتح", "Open")}
                </a>
                {share.qr && (
                  <a className="btn" download="page-qr.png" href={share.qr}>
                    QR ↓
                  </a>
                )}
              </div>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
