import React, { useState, useEffect } from "react";
import { use, convertPages, Card, Zero, cash, num } from "./ui";
import {
  Plus,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  GripVertical,
  Monitor,
  Smartphone,
  RefreshCcw,
  ChevronDown,
} from "lucide-react";
import { uid, day, track, channels } from "./model";
import { copy, csv } from "./manage";
import {
  publicConfig,
  kinds,
  variantReport,
  winner,
  evaluateRule,
  runRules,
  encodePage,
} from "./conversion";
import { OfferPage, pulse } from "./presentation";
import "./offer6.css";
import "./convert.css";
const letter = (i) => String.fromCharCode(65 + i);
function Field({
  name,
  v,
  set,
  k,
  type = "text",
  options,
  min = 0,
  max = 1000000,
}) {
  const prop = {
    name: k,
    value: v[k] ?? "",
    onChange: (e) =>
      set({
        ...v,
        [k]:
          type === "number" && e.target.value !== ""
            ? Math.min(max, Math.max(min, +e.target.value))
            : e.target.value,
      }),
  };
  return (
    <label>
      {name}
      {options ? (
        <select {...prop}>
          {options.map(([id, a]) => (
            <option value={id} key={id}>
              {a}
            </option>
          ))}
        </select>
      ) : type === "area" ? (
        <textarea {...prop} />
      ) : (
        <input
          {...prop}
          type={type}
          {...(type === "number" ? { min, max } : {})}
        />
      )}
    </label>
  );
}
const form = (v, set) => (k, name, type, options, min, max) => (
  <Field {...{ k, name, type, options, min, max, v, set }} />
);
function block(type, text = "", url = "") {
  return {
    type,
    url,
    text,
    align: "center",
    size: type === "title" ? 44 : 18,
    mobile: type === "title" ? 30 : 16,
    color: "",
    hideMobile: false,
  };
}
function initial(p, l, ar, kind = "review") {
  const t = (a, b) => (ar ? a : b);
  const blocks = [
    block("title", p?.name || t("اكتب عنوان العرض", "Your offer headline")),
  ];
  if (kind !== "short")
    blocks.push(
      block(
        "text",
        p?.benefit ||
          t(
            "وضّح الميزة الأساسية ولمن يناسب هذا العرض",
            "Explain who this offer is for and its key benefit",
          ),
      ),
    );
  if (kind === "review")
    blocks.push(
      block(
        "bullets",
        t(
          "أضف أهم ميزة\nاذكر قيدًا يؤثر في قرار الشراء",
          "Add the key benefit\nDescribe one limitation",
        ),
      ),
    );
  blocks.push(
    block(
      "button",
      t("شوف تفاصيل العرض", "Explore the offer"),
      l ? track(l) : "",
    ),
  );
  if (kind === "compare" || kind === "bio")
    blocks.push(
      block("title", t("الخيار الثاني", "Second option")),
      block("button", t("اعرف المزيد", "Learn more")),
    );
  if (kind === "lead")
    blocks.push(
      block("embed", t("سجّل عبر النموذج الخارجي", "Open signup form")),
    );
  return { id: uid(), link: l?.id || "", blocks, weight: 100 };
}
function read(a) {
  try {
    return JSON.parse(a?.design);
  } catch {
    return null;
  }
}
export function Nav6({ page, onPick }) {
  const { t, title, go } = use();
  return (
    <div>
      <div className="row spread v6caption">
        <b>{t("التتبع والتحويل", "Tracking & conversion")}</b>
        <small>V6</small>
      </div>
      <div className="probar">
        {convertPages.map(([k, I], i) => (
          <button
            key={k}
            aria-current={page === k}
            onClick={() => (onPick ? onPick(k) : go(k))}
          >
            <I size={21} />
            <span>{title(k)}</span>
            <small>0{i + 1}</small>
          </button>
        ))}
      </div>
    </div>
  );
}
export function Conversion({ page }) {
  const { t, filter, edit, focus, go } = use();
  if (!filter("projects").length)
    return (
      <div className="stack">
        <Nav6 page={page} />
        <Zero
          action={
            <button className="primary" onClick={() => edit("projects")}>
              {t("إنشاء مشروع", "New project")}
            </button>
          }
        >
          {t(
            "ابدأ بمشروع لحفظ الروابط والقواعد",
            "Create a project for links and rules",
          )}
        </Zero>
      </div>
    );
  return (
    <div className="stack pro cv6">
      {page === "rules" ? (
        <>
          <Nav6 page={page} />
          <Rules key={focus} />
        </>
      ) : (
        <Studio key={page + focus} page={page} />
      )}
    </div>
  );
}
function Studio({ page }) {
  const ctx = use(),
    { t, ar, db, filter, go, focus, commit, notify, mode } = ctx;
  const list = filter("assets").filter((a) => a.builder === "tracker");
  function fresh(project = filter("projects")[0].id) {
    const l = db.links.find(
        (x) => x.project === project && (!x.expiry || x.expiry >= day()),
      ),
      p = db.products.find((x) => x.id === l?.product);
    const a = initial(p, l, ar, page === "tracker" ? "short" : "review");
    return {
      project,
      id: uid(),
      ar,
      name: p?.name || t("عرض جديد", "New offer"),
      variants: [a],
      accent: "#e60023",
      bg: "#101216",
      ink: "#f4f6f7",
      font: "Cairo",
      width: 720,
      rev: 0,
    };
  }
  const [v, V] = useState(
      () => read(list.find((x) => x.id === focus) || list[0]) || fresh(),
    ),
    [idx, I] = useState(0),
    [sel, S] = useState(0),
    [phone, M] = useState(false),
    [busy, B] = useState(false),
    [err, E] = useState(""),
    [share, U] = useState(""),
    [source, R] = useState("");
  const saved = list.find((x) => x.id === v.id),
    a = v.variants[idx] || v.variants[0],
    b = a.blocks[sel] || a.blocks[0],
    links = db.links.filter((x) => x.project === v.project);
  const route =
    location.origin +
    "/go/" +
    v.id +
    (source ? "?utm_source=" + encodeURIComponent(source) : "");
  const dirty = saved?.design !== JSON.stringify(v);
  function set(x) {
    V(x);
    E("");
    U("");
  }
  function load(x) {
    set(x);
    I(0);
    S(0);
    R("");
  }
  function variant(x) {
    set({ ...v, variants: v.variants.map((y) => (y === a ? x : y)) });
  }
  function parts(blocks, i = sel) {
    variant({ ...a, blocks });
    S(Math.max(0, Math.min(i, blocks.length - 1)));
  }
  function move(from, to) {
    if (from < 0 || from >= a.blocks.length || to < 0 || to >= a.blocks.length)
      return;
    const arr = [...a.blocks];
    arr.splice(to, 0, arr.splice(from, 1)[0]);
    parts(arr, to);
  }
  function attach(id) {
    const link = links.find((x) => x.id === id);
    const i = a.blocks.findIndex((x) => x.type === "button");
    variant({
      ...a,
      link: id,
      blocks: a.blocks.map((x, j) =>
        i === j && link ? { ...x, url: track(link) } : x,
      ),
    });
    if (i !== -1) S(i);
  }
  function persist(x = v) {
    if (!x.name.trim()) return false;
    const item = {
      id: x.id,
      name: x.name,
      project: x.project,
      builder: "tracker",
      kind: "file",
      design: JSON.stringify(x),
      tags: "V6",
    };
    return commit({
      ...db,
      assets: [item, ...db.assets.filter((y) => y.id !== item.id)],
    });
  }
  function navigate(k) {
    if (k === page || busy) return;
    if (dirty && page !== "insights" && !persist()) return;
    go(k, v.id);
  }
  const secretKey = "affios.owner." + v.id;
  let problem = "";
  try {
    publicConfig(v);
  } catch (e) {
    problem =
      {
        weight: t("المجموع لازم يكون ١٠٠٪", "Weights must total 100%"),
        url: t(
          "أكمل روابط HTTPS في كل نسخة",
          "Complete HTTPS links in every variant",
        ),
        cta: t(
          "أضف زرًا ظاهرًا على الموبايل لكل نسخة",
          "Add a mobile-visible button per variant",
        ),
        text: t("أكمل نصوص الأقسام", "Complete all sections"),
      }[e.message] ||
      t("راجع الاسم والأقسام والنسب", "Check name, sections and weights");
  }
  if (
    v.variants.some(
      (x) =>
        x.link &&
        !links.some(
          (l) =>
            l.id === x.link &&
            (!l.expiry || l.expiry >= day()) &&
            x.blocks.some((y) => y.type === "button" && y.url === track(l)),
        ),
    )
  )
    problem = t(
      "الرابط المحفوظ تغيّر أو انتهى. أعد اختياره أو افصل الربط.",
      "Saved URL changed or expired. Reselect it or unlink.",
    );
  async function publish(op) {
    E("");
    B(true);
    try {
      if (op === "snapshot") {
        U(location.origin + "/visit.html#" + (await encodePage(v)));
        return;
      }
      if (mode === "demo") throw Error("demo");
      let secret = localStorage.getItem(secretKey);
      if (!secret && !v.rev) {
        secret = Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) =>
          n.toString(16).padStart(2, "0"),
        ).join("");
        localStorage.setItem(secretKey, secret);
      }
      if (!secret) throw Error("denied");
      const result = await pulse({
        op,
        id: v.id,
        secret,
        rev: v.rev,
        config: op === "save" ? publicConfig(v) : undefined,
      });
      const next = {
        ...v,
        rev: result.rev,
        live: result.live,
        ...(op === "save" ? { published: JSON.stringify(v.variants) } : {}),
      };
      V(next);
      if (!persist(next))
        E(
          t(
            "تغيّرت حالة الرابط على الخادم. أعد حفظ المسودة محليًا.",
            "Remote change saved. Save locally again.",
          ),
        );
    } catch (e) {
      E(
        e.message === "demo"
          ? t(
              "انتقل لبياناتك الشخصية للنشر الدائم",
              "Switch to personal mode to publish",
            )
          : e.message === "denied"
            ? t(
                "مفتاح الإدارة غير متاح على هذا الجهاز",
                "Management key unavailable on this device",
              )
            : e.message === "conflict"
              ? t(
                  "الإصدار تغيّر. راجع آخر نسخة محفوظة.",
                  "Revision changed. Check your latest save.",
                )
              : t(
                  "تعذّر تنفيذ الطلب. راجع الاتصال وحجم الصفحة.",
                  "Request failed. Check connection and page size.",
                ),
      );
    } finally {
      B(false);
    }
  }
  const f = form(v, set),
    bf = form(b, (x) => {
      const blocks = a.blocks.map((y) => (y === b ? x : y));
      variant({
        ...a,
        blocks,
        link: b.type === "button" && x.url !== b.url ? "" : a.link,
      });
    });
  const labels = [
    t("عنوان", "Title"),
    t("نص", "Text"),
    t("صورة", "Image"),
    t("فيديو", "Video"),
    t("زر عرض", "Offer button"),
    t("مميزات", "Benefits"),
    t("اقتباس", "Quote"),
    t("سؤال وجواب", "FAQ"),
    t("رابط نموذج", "Form link"),
    t("مسافة", "Space"),
  ];
  const primaryButton = a.blocks.find((x) => x.type === "button");
  const sourcePicker = (
    <select
      aria-label="Saved"
      value={saved?.id || ""}
      onChange={(e) =>
        load(read(list.find((x) => x.id === e.target.value)) || fresh())
      }
    >
      <option value="">{t("مسودة جديدة", "New draft")}</option>
      {list.map((x) => (
        <option key={x.id} value={x.id}>
          {x.name} · {x.id.slice(0, 4)}
        </option>
      ))}
    </select>
  );
  const linkPicker = (
    <label>
      {t(
        "ربط بالسجل المالي عبر رابط تتبّع",
        "Connect finance via tracking link",
      )}
      <select
        aria-label="Link"
        value={a.link || ""}
        onChange={(e) => attach(e.target.value)}
      >
        <option value="">{t("رابط يدوي", "Custom link")}</option>
        {links.map((x) => (
          <option key={x.id} value={x.id}>
            {x.name} · {x.sub || x.id.slice(0, 4)}
          </option>
        ))}
      </select>
    </label>
  );
  const tabs = (
    <div className="row wrap">
      {v.variants.map((x, i) => (
        <button
          key={x.id}
          className={i === idx ? "primary" : ""}
          onClick={() => {
            I(i);
            S(0);
          }}
        >
          {letter(i)} · {x.weight}%
        </button>
      ))}
      {v.variants.length < 8 && (
        <button
          onClick={() => {
            const all = [
                ...v.variants,
                { ...structuredClone(a), id: uid(), link: "" },
              ],
              w = Math.floor(100 / all.length);
            set({
              ...v,
              variants: all.map((x, i) => ({
                ...x,
                weight: i === 0 ? w + (100 % all.length) : w,
              })),
            });
            I(all.length - 1);
            S(0);
          }}
        >
          <Plus size={15} />
          {t("نسخة", "Variant")}
        </button>
      )}
    </div>
  );
  return (
    <>
      <Nav6 page={page} onPick={navigate} />
      <div className="row wrap spread">
        {sourcePicker}
        {page !== "insights" && (
          <div className="row wrap">
            <button onClick={() => load(fresh(v.project))}>
              <Plus size={15} />
              {t("جديد", "New")}
            </button>
            <button
              onClick={() => persist()}
              disabled={busy || !dirty || !v.name.trim()}
            >
              {t("حفظ المسودة", "Save draft")}
            </button>
          </div>
        )}
      </div>
      {page === "insights" ? (
        <Analytics key={v.id} v={v} />
      ) : (
        <>
          <fieldset className="stack" disabled={busy}>
            <Card
              title={
                page === "traffic"
                  ? t("تجربة توزيع الزيارات", "Traffic experiment")
                  : t("إعداد العرض", "Offer setup")
              }
              extra={tabs}
            >
              <div className="toolfields">
                {f("name", t("اسم الصفحة العام", "Public page name"))}
                {!saved && (
                  <label>
                    {t("المشروع", "Project")}
                    <select
                      value={v.project}
                      onChange={(e) => load(fresh(e.target.value))}
                    >
                      {filter("projects").map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {linkPicker}
                <label>
                  {t("لغة الزائر", "Visitor language")}
                  <select
                    value={String(v.ar)}
                    onChange={(e) =>
                      set({ ...v, ar: e.target.value === "true" })
                    }
                  >
                    <option value="true">العربية</option>
                    <option value="false">English</option>
                  </select>
                </label>
              </div>
              {page !== "designer" && primaryButton && (
                <label>
                  {t("وجهة زر العرض · HTTPS", "Destination · HTTPS")}
                  <input
                    dir="ltr"
                    type="url"
                    value={primaryButton.url}
                    onChange={(e) =>
                      variant({
                        ...a,
                        link: "",
                        blocks: a.blocks.map((x) =>
                          x === primaryButton
                            ? { ...x, url: e.target.value }
                            : x,
                        ),
                      })
                    }
                  />
                </label>
              )}
              {page === "traffic" && (
                <>
                  <div className="splitbar">
                    {v.variants.map((x, i) => (
                      <div
                        key={x.id}
                        style={{
                          flex: +x.weight,
                          background: "hsl(" + (350 + i * 49) + " 69% 43%)",
                        }}
                      >
                        {letter(i)}
                      </div>
                    ))}
                  </div>
                  {v.variants.map((x, i) => (
                    <div className="row wrap" key={x.id}>
                      <b>{letter(i)}</b>
                      <div className="grow">
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={x.weight}
                          onChange={(e) =>
                            set({
                              ...v,
                              variants: v.variants.map((y) =>
                                y === x ? { ...y, weight: +e.target.value } : y,
                              ),
                            })
                          }
                        />
                        <small dir="ltr">
                          {x.blocks
                            .find((y) => y.type === "button")
                            ?.url?.slice(0, 65)}
                        </small>
                      </div>
                      <b>{x.weight}%</b>
                      <button
                        onClick={() => {
                          I(i);
                          S(0);
                        }}
                      >
                        {t("تعديل", "Edit")}
                      </button>
                      {v.variants.length > 1 && (
                        <button
                          onClick={() => {
                            const rest = v.variants.filter((y) => y !== x);
                            set({
                              ...v,
                              variants: rest.map((y, n) =>
                                n ? y : { ...y, weight: y.weight + x.weight },
                              ),
                            });
                            I(0);
                            S(0);
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                  <small>
                    {t(
                      "توزيع عشوائي ثابت داخل جلسة التبويب لمدة ٣٠ دقيقة. استخدم رابط تتبع مختلف لكل نسخة لقياس المبيعات.",
                      "Random allocation persists 30 minutes per tab. Use separate tracked destinations per variant for sales analysis.",
                    )}
                  </small>
                </>
              )}
            </Card>
            <div className="studio6">
              <div className="stack">
                {page === "designer" && (
                  <Card title={t("التصميم", "Appearance")}>
                    <select
                      aria-label="Layout"
                      value=""
                      onChange={(e) => {
                        if (
                          e.target.value &&
                          confirm(
                            t(
                              "استبدال أقسام النسخة الحالية بالقالب؟",
                              "Replace this variant with the template?",
                            ),
                          )
                        )
                          parts(
                            initial(
                              db.products.find(
                                (x) =>
                                  x.id ===
                                  links.find((y) => y.id === a.link)?.product,
                              ),
                              links.find((y) => y.id === a.link),
                              v.ar,
                              e.target.value,
                            ).blocks,
                            0,
                          );
                      }}
                    >
                      <option value="">
                        {t("اختيار قالب", "Load template")}
                      </option>
                      {[
                        ["review", t("مراجعة", "Review")],
                        ["compare", t("مقارنة", "Compare")],
                        ["short", t("عرض سريع", "Quick offer")],
                        ["bio", "Link in bio"],
                        ["lead", t("تسجيل خارجي", "External signup")],
                      ].map(([k, l]) => (
                        <option key={k} value={k}>
                          {l}
                        </option>
                      ))}
                    </select>
                    <div className="toolfields">
                      {f("bg", t("الخلفية", "Background"), "color")}
                      {f("ink", t("النص", "Text"), "color")}
                      {f("accent", t("الزر", "Button"), "color")}
                    </div>
                    {f(
                      "font",
                      t("الخط", "Font"),
                      "",
                      ["Cairo", "serif", "sans-serif"].map((x) => [x, x]),
                    )}
                    {f("width", t("العرض", "Width"), "number", null, 340, 1100)}
                    <div className="row wrap">
                      {kinds.map((k, i) => (
                        <button
                          key={k}
                          disabled={a.blocks.length >= 40}
                          onClick={() =>
                            parts(
                              [...a.blocks, block(k, labels[i])],
                              a.blocks.length,
                            )
                          }
                        >
                          + {labels[i]}
                        </button>
                      ))}
                    </div>
                  </Card>
                )}
                <Card
                  title={
                    t("محتوى النسخة", "Variant content") + " " + letter(idx)
                  }
                >
                  {a.blocks.map((x, i) => (
                    <button
                      key={i}
                      draggable
                      onDragStart={(e) =>
                        e.dataTransfer.setData("text/plain", String(i))
                      }
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        move(Number(e.dataTransfer.getData("text/plain")), i);
                      }}
                      className={"layer6 " + (b === x ? "current" : "")}
                      onClick={() => S(i)}
                    >
                      <GripVertical size={15} />
                      {labels[kinds.indexOf(x.type)]}
                      <small>{x.text.slice(0, 22)}</small>
                    </button>
                  ))}
                  {b.type !== "spacer" &&
                    bf(
                      "text",
                      b.type === "faq"
                        ? t(
                            "السؤال ثم الإجابة في السطر التالي",
                            "Question then answer on next line",
                          )
                        : t("النص", "Copy"),
                      "area",
                    )}
                  {["button", "embed", "video", "image"].includes(b.type) &&
                    bf(
                      "url",
                      b.type === "video" ? "HTTPS · MP4" : "HTTPS",
                      "url",
                    )}
                  {page === "designer" && (
                    <>
                      <div className="fields">
                        {bf(
                          "size",
                          t("الكمبيوتر", "Desktop"),
                          "number",
                          null,
                          12,
                          80,
                        )}
                        {bf(
                          "mobile",
                          t("الموبايل", "Mobile"),
                          "number",
                          null,
                          12,
                          52,
                        )}
                      </div>
                      {bf("align", t("المحاذاة", "Alignment"), "", [
                        ["center", t("وسط", "Center")],
                        ["right", t("يمين", "Right")],
                        ["left", t("يسار", "Left")],
                      ])}
                      <div className="row wrap">
                        {bf("color", t("لون خاص", "Custom color"), "color")}
                        <button
                          onClick={() =>
                            parts(
                              a.blocks.map((x) =>
                                x === b ? { ...x, color: "" } : x,
                              ),
                            )
                          }
                        >
                          {t("افتراضي", "Reset")}
                        </button>
                        <button
                          onClick={() =>
                            parts(
                              a.blocks.map((x) =>
                                x === b
                                  ? { ...x, hideMobile: !b.hideMobile }
                                  : x,
                              ),
                            )
                          }
                        >
                          {b.hideMobile
                            ? t("إظهار للموبايل", "Show on mobile")
                            : t("إخفاء للموبايل", "Hide on mobile")}
                        </button>
                      </div>
                      <div className="row wrap">
                        <button onClick={() => move(sel, sel - 1)}>
                          <ArrowUp size={15} />
                        </button>
                        <button onClick={() => move(sel, sel + 1)}>
                          <ArrowDown size={15} />
                        </button>
                        <button
                          disabled={a.blocks.length >= 40}
                          onClick={() =>
                            parts([...a.blocks, { ...b }], a.blocks.length)
                          }
                        >
                          <Copy size={15} />
                        </button>
                        <button
                          disabled={a.blocks.length === 1}
                          onClick={() => parts(a.blocks.filter((x) => x !== b))}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </>
                  )}
                </Card>
              </div>
              <Card
                title={t("معاينة تفاعلية", "Live preview")}
                cls="preview6"
                extra={
                  <button onClick={() => M(!phone)}>
                    {phone ? <Monitor size={16} /> : <Smartphone size={16} />}
                    {phone ? t("كمبيوتر", "Desktop") : t("موبايل", "Mobile")}
                  </button>
                }
              >
                <OfferPage
                  v={v}
                  a={a}
                  preview
                  mobile={phone}
                  active={sel}
                  select={S}
                  reorder={move}
                />
                <small>
                  {t(
                    "اختار قسم من المعاينة لتعديله، واسحبه لترتيبه. الزائر يضغط على الزر للانتقال للموقع الظاهر تحته.",
                    "Select sections to edit or drag to reorder. Visitors click through to the displayed destination.",
                  )}
                </small>
                {page !== "designer" && (
                  <button onClick={() => navigate("designer")}>
                    {t("تحرير التصميم بالكامل", "Open full editor")}
                  </button>
                )}
              </Card>
            </div>
            <Card title={t("مركز النشر", "Publish")} cls="prohero">
              <small>
                {t(
                  "النشر يشارك النص والوسائط والروابط فقط. مفتاح الإدارة في هذا المتصفح، ومسح بيانات الموقع يفقدك التحكم. راجع شروط شبكتك قبل مشاركة الرابط.",
                  "Only page content and destinations are published. Management key stays in this browser. Clearing site data loses access. Check network terms.",
                )}
              </small>
              {problem && <div className="protip">{problem}</div>}
              <div className="row wrap">
                <button
                  disabled={!!problem || mode === "demo"}
                  className="primary"
                  onClick={() => publish("save")}
                >
                  {v.rev
                    ? t("نشر التعديلات بنفس الرابط", "Republish at same URL")
                    : t("نشر رابط دائم", "Publish permanent link")}
                </button>
                <button
                  disabled={!!problem}
                  onClick={() => publish("snapshot")}
                >
                  {t("نسخة مشاركة بدون تتبع", "Untracked snapshot")}
                </button>
                {v.live && (
                  <button onClick={() => publish("pause")}>
                    {t("إيقاف الرابط", "Pause link")}
                  </button>
                )}
              </div>
              {mode === "demo" && (
                <small>
                  {t(
                    "النشر الدائم متاح من وضع بياناتك الشخصية.",
                    "Switch to personal mode to publish tracked pages.",
                  )}
                </small>
              )}
              {busy && "…"}
              {err && <div role="alert">{err}</div>}
              {v.rev > 0 && (
                <>
                  {v.live ? t("منشور", "Live") : t("متوقف", "Paused")} · V
                  {v.rev}
                  <label>
                    UTM source
                    <input
                      dir="ltr"
                      placeholder="instagram"
                      value={source}
                      onChange={(e) =>
                        R(
                          e.target.value
                            .replace(/[^a-zA-Z0-9._-]/g, "")
                            .slice(0, 80),
                        )
                      }
                    />
                  </label>
                </>
              )}
              {[v.live && route, share].filter(Boolean).map((url) => (
                <div className="row wrap" key={url}>
                  <input dir="ltr" className="grow" readOnly value={url} />
                  <button onClick={() => copy(url, ctx)}>
                    {t("نسخ", "Copy")}
                  </button>
                  <a
                    className="btn"
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t("فتح", "Open")}
                  </a>
                </div>
              ))}
            </Card>
          </fieldset>
        </>
      )}
    </>
  );
}
function Analytics({ v }) {
  const { t, db, go } = use(),
    [result, D] = useState(null),
    [err, E] = useState(""),
    [dim, K] = useState("source"),
    [days, N] = useState(30),
    [busy, B] = useState(false);
  async function sync() {
    B(true);
    E("");
    try {
      const secret = localStorage.getItem("affios.owner." + v.id);
      if (!secret) throw Error();
      D(await pulse({ op: "stats", id: v.id, secret }));
    } catch {
      E(
        t(
          "تعذّر تحميل التقرير. استخدم المتصفح اللي نشر الرابط وتحقق من الاتصال.",
          "Unable to read stats. Check network and use the publishing browser.",
        ),
      );
    } finally {
      B(false);
    }
  }
  useEffect(() => {
    if (v.rev) sync();
  }, [v.id]);
  if (!v.rev)
    return (
      <Zero
        action={
          <button onClick={() => go("tracker", v.id)}>
            {t("تجهيز رابط", "Build link")}
          </button>
        }
      >
        {t(
          "اختر رابطًا منشورًا لعرض الزيارات الفعلية",
          "Select a published page for live results",
        )}
      </Zero>
    );
  const utc = (n) =>
      new Date(Date.now() + 86400000 * n).toISOString().slice(0, 10),
    start = utc(1 - days),
    end = utc(0);
  const all = (result?.events || []).filter(
      (e) => e.date >= start && e.date <= end,
    ),
    events = all.filter((e) => e.rev === v.rev);
  const cfg = { ...v, variants: JSON.parse(v.published) };
  const rows = variantReport(cfg, db, events, start, end),
    win = winner(rows);
  const counts = events.reduce(
    (s, e) => [s[0] + e.visits, s[1] + e.outs],
    [0, 0],
  );
  const groups = new Map();
  for (const e of events) {
    const k = e[dim] ?? "—",
      s = groups.get(k) || [0, 0];
    groups.set(k, [s[0] + e.visits, s[1] + e.outs]);
  }
  return (
    <>
      <Card
        title={v.name + " · V" + v.rev}
        cls="prohero"
        extra={
          <div className="row">
            <select value={days} onChange={(e) => N(+e.target.value)}>
              {[7, 14, 30, 90].map((d) => (
                <option key={d} value={d}>
                  {d}d
                </option>
              ))}
            </select>
            <button onClick={sync} disabled={busy}>
              <RefreshCcw size={16} />
            </button>
          </div>
        }
      >
        {err && <p role="alert">{err}</p>}
        {busy && "…"}
        {result && (
          <>
            <small>
              {result.live ? t("منشور", "Published") : t("متوقف", "Paused")} ·
              UTC ·{" "}
              {t(
                "جلسات التبويب للنسخة المنشورة الحالية.",
                "Tab sessions for current revision.",
              )}
            </small>
            {result.rev !== v.rev && (
              <p>
                {t(
                  "هناك إصدار أحدث من المسودة المحلية.",
                  "Newer revision online.",
                )}
              </p>
            )}
            {result.events.length > 10000 && (
              <p>
                {t(
                  "بيانات جزئية لأحدث ١٠٠٠١ مجموعة",
                  "Partial data, latest 10,001 groups",
                )}
              </p>
            )}
            <div className="pronumbers">
              {[
                [t("الجلسات", "Sessions"), counts[0]],
                [t("انتقلت للخارج", "Clicked out"), counts[1]],
                [t("تسرب", "Lost"), counts[0] - counts[1]],
                [
                  "CTR",
                  counts[0] ? num((100 * counts[1]) / counts[0]) + "%" : "—",
                ],
              ].map(([k, x]) => (
                <div key={k}>
                  {k}
                  <strong>{x}</strong>
                </div>
              ))}
            </div>
            <div className="funnel6">
              <div>{counts[0]}</div>
              <div
                style={{
                  width:
                    Math.max(
                      15,
                      counts[0] ? (100 * counts[1]) / counts[0] : 0,
                    ) + "%",
                }}
              >
                {counts[1]}
              </div>
            </div>
            <div className="row wrap">
              <button
                onClick={() => csv("sessions", all)}
                disabled={!all.length}
              >
                {t("كل الإصدارات", "All revisions")} ↓ CSV
              </button>
              <button onClick={() => go("report")}>
                {t("تسجيل النتائج", "Log results")}
              </button>
              <button onClick={() => go("revenue")}>
                {t("مراجعة العمولات", "Review commissions")}
              </button>
            </div>
          </>
        )}
      </Card>
      {result && (
        <>
          <Card
            title={t("مقارنة النسخ", "Variant comparison")}
            extra={
              <button onClick={() => go("traffic", v.id)}>
                {t("تعديل التوزيع", "Adjust weights")}
              </button>
            }
          >
            {rows.map((x, i) => (
              <div className="propost" key={x.id}>
                <div className="row spread">
                  <b>
                    {letter(i)} · {cfg.variants[i].weight}%
                  </b>
                  <b dir="ltr">
                    {x.outs} / {x.visits} · {num(x.ctr)}%
                  </b>
                </div>
                <progress max="100" value={x.ctr || 0} />
                {x.range && (
                  <small dir="ltr">
                    95% · {x.range.map((r) => num(r) + "%").join(" – ")}
                  </small>
                )}
                {x.matched ? (
                  <div className="pronumbers">
                    <div>
                      {t("مبيعات", "Orders")}
                      <strong>{x.sales}</strong>
                    </div>
                    <div>
                      {t("الصافي", "Net")}
                      <strong>{cash(x.net)}</strong>
                    </div>
                    <div>
                      {t("الصافي / جلسة", "Net / session")}
                      <strong>{cash(x.rpv)}</strong>
                    </div>
                  </div>
                ) : (
                  <small>
                    {t(
                      "اربط النسخة برابط مالي منفصل ومطابق لتظهر المبيعات.",
                      "Use a matching, distinct finance link to show orders.",
                    )}
                  </small>
                )}
              </div>
            ))}
            <small>
              {t(
                "المبيعات من سجلات الرابط خلال الفترة، وقد تشمل مصادر أخرى. النقرات لا تثبت الشراء.",
                "Sales use matching link records in this period and can include other traffic. Clicks do not confirm purchases.",
              )}
            </small>
            {rows.length > 1 && (
              <div className="protip">
                {win
                  ? t(
                      "أعلى انتقال للعرض بتباعد نطاقات الثقة · ",
                      "Leading outbound rate · ",
                    ) + letter(rows.findIndex((x) => x.id === win))
                  : t(
                      "النتيجة غير محسومة. نحتاج ١٠٠ جلسة على الأقل لكل نسخة ونطاقات ثقة غير متداخلة.",
                      "Inconclusive. Require 100+ sessions per variant and non-overlapping confidence intervals.",
                    )}
              </div>
            )}
          </Card>
          <Card
            title={t("تفاصيل الزيارات", "Breakdown")}
            extra={
              <select value={dim} onChange={(e) => K(e.target.value)}>
                {[
                  ["source", t("المصدر", "Source")],
                  ["country", t("الدولة", "Country")],
                  ["device", t("الجهاز", "Device")],
                  ["date", t("اليوم", "Day")],
                  ["hour", "UTC hour"],
                ].map(([k, a]) => (
                  <option value={k} key={k}>
                    {a}
                  </option>
                ))}
              </select>
            }
          >
            {[...groups]
              .sort((a, b) => b[1][0] - a[1][0])
              .map(([k, x]) => (
                <div key={k}>
                  <div className="row spread">
                    <b>{k}</b>
                    <span dir="ltr">
                      {x[1]} / {x[0]}
                    </span>
                  </div>
                  <progress max={counts[0] || 1} value={x[0]} />
                </div>
              ))}
          </Card>
        </>
      )}
    </>
  );
}
function Rules() {
  const { db, filter, focus, t, commit, go, notify } = use();
  const list = filter("assets").filter((x) => x.builder === "rules");
  const when = [
    [
      "nosale",
      t("نقرات بدون بيع أو عمولة معلقة ≥", "Clicks without sales or pending ≥"),
    ],
    ["profit", t("الصافي موجب ≥ $", "Profit ≥ $")],
    [
      "loss",
      t("خسارة لا يغطيها المعلق ≥ $", "Loss not covered by pending ≥ $"),
    ],
    ["expiry", t("انتهاء رابط خلال أيام", "Link expires within days")],
    ["low", t("التحويل أقل من %", "Conversion below %")],
  ];
  const actions = [
    ["task", t("مهمة", "Task")],
    ["alert", t("تنبيه في المهام العاجلة", "High priority task")],
    ["draft", t("فكرة في المحتوى", "Content idea")],
  ];
  const fresh = () => ({
    id: uid(),
    name: t("مراجعة الأداء", "Performance check"),
    project: filter("projects")[0].id,
    product: "",
    days: 30,
    min: 100,
    threshold: 200,
    when: "nosale",
    action: "alert",
    channel: "Instagram",
    title: t("راجع الرابط وصفحة العرض", "Review link and offer page"),
    enabled: true,
    automatic: false,
    builder: "rules",
    kind: "file",
  });
  const [r, R] = useState(() => list.find((x) => x.id === focus) || fresh()),
    f = form(r, (x) => R(x.project === r.project ? x : { ...x, product: "" })),
    out = evaluateRule(r, db);
  const valid = r.title.trim() && r.name.trim() && r.threshold > 0 && r.min > 0;
  function save(run) {
    const next = {
      ...db,
      assets: [r, ...db.assets.filter((x) => x.id !== r.id)],
    };
    const { next: updated, created } = run
      ? runRules(next, [r])
      : { next, created: [] };
    if (commit(updated, false) && run)
      notify(
        created.length
          ? t("تم تنفيذ القاعدة", "Rule executed")
          : t(
              "الشرط غير متحقق أو الإجراء مسجّل بالفعل",
              "Condition unmet or already processed",
            ),
      );
  }
  const history = [...db.tasks, ...db.content].filter(
    (x) => x.workflow === r.id,
  );
  return (
    <div className="prosplit">
      <Card
        title={t("قواعد محفوظة", "Saved workflows")}
        extra={<button onClick={() => R(fresh())}>＋</button>}
      >
        {list.map((x) => (
          <button
            className={x.id === r.id ? "primary" : ""}
            key={x.id}
            onClick={() => R(x)}
          >
            {x.name} ·{" "}
            {x.enabled
              ? x.automatic
                ? t("تلقائي", "Auto")
                : t("يدوي", "Manual")
              : t("متوقف", "Paused")}
          </button>
        ))}
        <small>
          {t(
            "التشغيل التلقائي محلي عند حفظ بيانات المنصة، ويتجنب تكرار إجراء مفتوح أو منفّذ اليوم. لا يعمل والمتصفح مغلق.",
            "Local automation runs on workspace saves. It skips open or same-day actions and stops when the browser closes.",
          )}
        </small>
        <h3>{t("سجل التنفيذ", "Execution history")}</h3>
        {history.map((x) => (
          <button key={x.id} onClick={() => go(x.stage ? "content" : "tasks")}>
            {x.executed} · {x.name}
          </button>
        ))}
      </Card>
      <Card title={t("بناء مسار آلي", "Workflow builder")}>
        {f("name", t("اسم القاعدة", "Workflow name"))}
        <div className="step6">
          <b>01 · {t("المصدر", "Source")}</b>
          {f(
            "project",
            t("المشروع", "Project"),
            "",
            filter("projects").map((x) => [x.id, x.name]),
          )}
          {f("product", t("المنتج", "Product"), "", [
            ["", t("الكل", "All")],
            ...db.products
              .filter((x) => x.project === r.project)
              .map((x) => [x.id, x.name]),
          ])}
        </div>
        <ChevronDown />
        <div className="step6">
          <b>02 · {t("الشرط", "Condition")}</b>
          {f("when", t("المؤشر", "Metric"), "", when)}
          <div className="fields">
            {f("threshold", t("القيمة", "Threshold"), "number")}
            {r.when !== "expiry" &&
              f(
                "days",
                t("الفترة", "Period"),
                "",
                [7, 14, 30, 90].map((x) => [x, x + "d"]),
              )}
          </div>
          {r.when === "low" &&
            f("min", t("أقل عدد نقرات", "Minimum clicks"), "number")}
        </div>
        <ChevronDown />
        <div className="step6">
          <b>03 · {t("الإجراء", "Action")}</b>
          {f("action", t("النوع", "Type"), "", actions)}
          {r.action === "draft" &&
            f(
              "channel",
              t("القناة", "Channel"),
              "",
              channels.map((x) => [x, x]),
            )}
          {f("title", t("العنوان", "Title"))}
        </div>
        <div className="protip">
          {out.hit
            ? t("الشرط متحقق", "Matched")
            : t("الشرط غير متحقق", "Not matched")}{" "}
          · {out.reason}
        </div>
        <div className="row wrap">
          {[
            ["enabled", t("نشطة", "Enabled")],
            [
              "automatic",
              t("تنفيذ تلقائي عند الحفظ", "Auto-run on workspace saves"),
            ],
          ].map(([k, a]) => (
            <React.Fragment key={k}>
              <input
                type="checkbox"
                aria-label={a}
                checked={r[k]}
                onChange={(e) => R({ ...r, [k]: e.target.checked })}
              />
              {a}
            </React.Fragment>
          ))}
        </div>
        <div className="row wrap">
          <button onClick={() => save(false)} disabled={!valid}>
            {t("حفظ القاعدة", "Save rule")}
          </button>
          <button
            className="primary"
            disabled={!valid || !r.enabled}
            onClick={() => save(true)}
          >
            {t("حفظ وتشغيل الآن", "Save and run")}
          </button>
        </div>
      </Card>
    </div>
  );
}
